"""Fusion Manage workspaces: which ones can hold items, whether the user may use one, and the fields and picklists it offers.

``GET /api/v3/workspaces`` lists the workspaces; the ones whose ``type`` is the revision controlled workspace type are offered for the
Items workspace.

Validating a workspace id means:

* ``GET /api/v3/workspaces/{id}`` succeeds and the workspace is not deleted.
* ``GET /api/v3/workspaces/{id}/users/@me/permissions`` shows the signed-in user holds the permissions the workspace kind needs
  (view/add/edit items).

A valid workspace also gives the mapping picker its fields (``GET /api/v3/workspaces/{id}/fields``) and, for each fixed-list field, the
options offered for its static value (``GET /api/v3/lookups/{name}``).
"""

from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable, Dict, Iterator, List, Optional, Set, Tuple
from urllib.parse import quote_plus

from ..auth.errors import AuthError
from ..config.workspace_models import ITEMS_KIND, WorkspaceKind, kind_texts
from ..core.logging_setup import get_logger, log_body
from ..core.i18n import t
from ..core.shapes import as_dict, as_list, dict_rows, dig, rows_in, whole
from .client import LOOKUPS, WORKSPACES, FmApiError, FmClient, last_segment
from .item_view import not_shown
from .permissions import REFUSED, missing, parse_granted, title
from .pages import field_id
from .sections import SectionService, _field_refs, parse_sections
from .workspace_schema import layout_of_fields, missing_fields, needs_layout, problems as schema_problems, read_layout

log = get_logger("fm.workspace")

PICKLIST_ORDER = "title"   # the options of a picklist are asked for by title, the order Fusion Manage lists them in (unasked, they come as they were created)
OPTIONS_PAGE = 100   # picklist options requested per call
MAX_OPTIONS = 2000   # stop reading a picklist after this many options
READERS = 4          # picklists read at once
WORKSPACES_PAGE = 100   # workspaces requested per call
MAX_WORKSPACES = 2000   # stop reading the list of workspaces after this many
WORKSPACES_BULK = "application/vnd.autodesk.plm.workspaces.bulk+json"
CLASSIFICATION_SECTION = "CLASSIFICATION"   # the ``sectionType`` of the section that holds a workspace's classification fields (the others are ``FIELDCONTAINER``)
GRID_VIEW = "13"   # /api/v3/workspaces/{id}/views/13: the Grid tab of an item (its columns are that view's fields)
REVISION_CONTROLLED_TYPE = "6"   # /api/v3/workspace-types/6: "Revision Controlled Workspace"

Field = Dict[str, Any]   # a workspace field as the mapping picker takes it (see ``_field``)
Options = List[Dict[str, str]]   # ``[{value: link, title}]``


def _type_id(row: Dict[str, Any]) -> str:
    """The id of a workspace's type ("" if it names none): ``type`` is a link, or an object holding one."""
    kind = row.get("type")
    return last_segment(kind.get("link") or kind.get("__self__") if isinstance(kind, dict) else kind)


def _option(item: Dict[str, Any]) -> Dict[str, str]:
    """``{value: link, title}`` of a picklist option row; an item of a workspace says which version it is (``[REV:w]``), which follows its title."""
    title = str(item.get("title") or item["link"])
    version = item.get("version")
    return {"value": str(item["link"]), "title": f"{title} {version}" if isinstance(version, str) and version else title}


def _field(row: Dict[str, Any], field_id: str) -> Field:
    """The picker's description of a workspace field.

    A fixed-list field takes one of its lookup's options. A field that links to another workspace (``picklistFieldDefinition``) and a field
    nobody can edit are left as text; the first keeps its lookup as ``link_lookup``. ``shown`` is whether the field is shown on items and
    ``computed`` whether Fusion Manage works its value out; ``order`` is where Fusion Manage lays it out (its ``displayOrder``)."""
    lookup_name = last_segment(row.get("picklist"))
    links = bool(row.get("picklistFieldDefinition"))
    return {"id": field_id, "title": str(row.get("name") or field_id),
            "type": str(as_dict(row.get("type")).get("title") or ""),
            "picklist": "" if links or row.get("editability") == "NEVER" else lookup_name,
            "link_lookup": lookup_name if links else "", "shown": not not_shown(row, set()), "computed": is_computed(row),
            "order": whole(row.get("displayOrder"))}


def is_computed(row: Dict[str, Any]) -> bool:
    """Whether a field's value is worked out by Fusion Manage (a computed field) rather than entered: its ``formulaField`` flag."""
    return row.get("formulaField") is True or row.get("derived") is True


def _field_places(layouts: Dict[str, Dict[str, Any]]) -> Dict[str, int]:
    """Where a section puts each field (from 0), by field id; a field in more than one section keeps its first place."""
    at: Dict[str, int] = {}
    for section in layouts.values():
        for place, ref in enumerate(_field_refs(section)):
            at.setdefault(field_id(ref), place)
    return at


def _verdict(kind: WorkspaceKind, valid: bool, message: str) -> Dict[str, Any]:
    """The outcome of validating a workspace of ``kind``."""
    return {"kind": kind.kind_id, "valid": valid, "message": message}


def _explain(exc: FmApiError, workspace_id: str) -> str:
    """Why reading the workspace failed, in words for the user."""
    if exc.status == 404:
        return t("data.fm_workspace_not_found", workspace=workspace_id)
    if exc.status in REFUSED:
        return t("data.fm_workspace_no_access", workspace=workspace_id)
    return str(exc)


class WorkspaceService:
    """Lists and validates workspaces, and reads their fields and picklists, through an ``FmClient``."""

    def __init__(self, client: FmClient) -> None:
        self._client = client

    def _rows(self, path_at: Callable[[int], str], cap: int, accept: Optional[str] = None) -> Iterator[Dict[str, Any]]:
        """The rows of a paged list, read a page at a time as they are asked for: until the list's total is reached, a page comes back
        empty, or ``cap`` rows have been read. ``path_at(offset)`` is the address of the page that starts at ``offset``."""
        offset = 0
        while offset < cap:
            path = path_at(offset)
            data = self._client.get_json(path) if accept is None else self._client.get_json(path, accept)
            rows = as_list(dig(data, "items"))
            if not rows:
                return
            yield from dict_rows(rows)
            offset += len(rows)   # the rows the page held, whether or not each is a usable object: that is where the next page starts
            if offset >= whole(dig(data, "totalCount")):
                return

    def all_workspaces(self) -> List[Dict[str, Any]]:
        """The tenant's workspaces that are not deleted or controlled, as ``[{id, name, revision}]`` sorted by name; ``revision`` is whether
        the workspace is revision controlled (the ones that hold items).

        Raises ``AuthError`` or ``FmApiError`` when the list cannot be read.
        """
        found: List[Dict[str, Any]] = []
        seen: List[str] = []
        # the bulk form: plain JSON leaves out each workspace's name and type
        rows = self._rows(lambda offset: f"{WORKSPACES}?offset={offset}&limit={WORKSPACES_PAGE}", MAX_WORKSPACES, WORKSPACES_BULK)
        for row in rows:
            if row.get("deleted") or row.get("controlled"):
                continue   # a controlled workspace (Components, Drawings) is not one that holds items
            workspace_id, kind_id = last_segment(row.get("__self__")), _type_id(row)
            seen.append(f"{row.get('name')}={kind_id or row.get('type')!r}")
            if workspace_id:
                found.append({"id": workspace_id, "name": str(row.get("name") or workspace_id), "revision": kind_id == REVISION_CONTROLLED_TYPE})
        log.info("Workspace types: %s; listed: %d", seen, len(found))
        found.sort(key=lambda w: w["name"].lower())
        return found

    def validate(self, kind: WorkspaceKind, workspace_id: str) -> Dict[str, Any]:
        """``{kind, valid, message}`` for one workspace id; a valid one also carries its ``fields``, ``picklists`` and ``fields_error``."""
        if not workspace_id.isdigit():   # the id goes into an address: nothing but digits may
            return _verdict(kind, False, t("data.fm_workspace_id_number"))
        base = f"{WORKSPACES}/{workspace_id}"
        refusal, workspace, granted = self._read_access(kind, workspace_id, base)
        if refusal:
            return refusal
        name = str(workspace.get("name") or workspace_id)
        lacking = missing(kind.required_permissions, granted)
        if lacking:
            return _verdict(kind, False, t("data.fm_workspace_lacking", name=name, missing=", ".join(title(p) for p in lacking)))
        return self._describe(kind, name, workspace_id, base)

    def _read_access(self, kind: WorkspaceKind, workspace_id: str, base: str) -> Tuple[Optional[Dict[str, Any]], Dict[str, Any], Set[str]]:
        """``(refusal, workspace, granted)``: the workspace and the permissions the user holds in it, or, when it cannot be used, the verdict that says why
        (and an empty workspace and no permissions)."""
        try:
            workspace = self._client.get_json(base)
            if not isinstance(workspace, dict) or workspace.get("deleted"):
                return _verdict(kind, False, t("data.fm_workspace_deleted", workspace=workspace_id)), {}, set()
            granted = parse_granted(self._client.get_json(f"{base}/users/@me/permissions"))
        except FmApiError as exc:
            log.warning("Workspace %s validation failed: %s", workspace_id, exc)
            verdict = _verdict(kind, False, _explain(exc, workspace_id))
            if exc.status in REFUSED:
                verdict["unauthorized"] = True   # the page says what to check, in a dialog
            return verdict, {}, set()
        except AuthError as exc:
            return _verdict(kind, False, t("data.fm_not_signed_in", reason=exc)), {}, set()
        return None, workspace, granted

    def _describe(self, kind: WorkspaceKind, name: str, workspace_id: str, base: str) -> Dict[str, Any]:
        """The verdict for a workspace the user may use: valid with its fields and picklists, or not valid when its fields or schema are wrong."""
        fields, fields_error = self.fields(base)   # read once: the schema check and the mapping picker both use it
        if kind.kind_id == ITEMS_KIND and not fields_error:   # only the Items workspace's copy checklist in Settings lays the fields out by section
            self._place(fields, workspace_id)
        if kind.schema is not None:
            wrong, lacking = (fields_error, []) if fields_error else self._schema_problem(kind, name, workspace_id, fields)
            if wrong:
                return {**_verdict(kind, False, wrong), "missing_fields": lacking}   # the ids it lacks: the page names them in a dialog
        picklists = {} if fields_error else self._picklists(fields)
        grid, grid_error = self.grid_fields(base) if kind.assign else ([], "")   # only a workspace that has a Variants grid is asked for its columns
        return {**_verdict(kind, True, t("data.fm_workspace_valid", name=name)), "fields": fields, "picklists": picklists, "fields_error": fields_error,
                "grid_fields": grid, "grid_error": grid_error}

    def _place(self, fields: List[Field], workspace_id: str) -> None:
        """Say which section of the form holds each field: its ``section`` (title), ``section_order`` (where the form puts that section, by its ``displayOrder``) and
        ``field_order`` (where the section puts the field). Fields of a classification section are left in none. A field no section holds, or any field when the sections cannot be read, has an empty
        ``section``; the workspace is usable without them."""
        layouts = self._form_sections(workspace_id)
        order = {section_id: place for place, section_id in enumerate(sorted(layouts, key=lambda i: whole(layouts[i].get("displayOrder"))))}   # as the form lays them out
        titles = {section_id: str(section.get("title") or section.get("name") or "") for section_id, section in layouts.items()}
        held = {field_id: last_segment(link) for field_id, link in parse_sections(list(layouts.values())).items()}
        at = _field_places(layouts)
        for field in fields:
            section_id = held.get(field["id"], "")
            field["section"] = titles.get(section_id, "")
            field["section_order"] = order.get(section_id, len(order))
            field["field_order"] = at.get(field["id"], 0)

    def _form_sections(self, workspace_id: str) -> Dict[str, Dict[str, Any]]:
        """The workspace's sections by id, without the classification sections; none when they cannot be read."""
        try:
            layouts = SectionService(self._client).layouts(workspace_id)
        except (FmApiError, AuthError) as exc:
            log.warning("Could not read the sections of workspace %s: %s", workspace_id, exc)
            return {}
        return {i: s for i, s in layouts.items() if s.get("sectionType") != CLASSIFICATION_SECTION}   # classification data is not copied: its fields are in no section offered

    def _schema_problem(self, kind: WorkspaceKind, name: str, workspace_id: str, fields: List[Field]) -> Tuple[str, List[str]]:
        """``(why, missing)``: why the workspace is not one the kind can work with ("" when it has everything its schema needs), and the ids of the
        fields it lacks (none when it could not be read)."""
        try:
            layout = read_layout(self._client, workspace_id, fields) if needs_layout(kind.schema) else layout_of_fields(fields)
        except FmApiError as exc:
            return t("data.schema_not_read", name=name, reason=exc), []
        except AuthError as exc:
            return t("data.fm_not_signed_in", reason=exc), []
        lacking = schema_problems(kind.schema, layout)
        if not lacking:
            return "", []
        why = t("data.schema_not_matching", name=name, kind=kind_texts(kind)[0], problems="; ".join(lacking))
        return why, missing_fields(kind.schema, layout)

    def _picklists(self, fields: List[Field]) -> Dict[str, Options]:
        """The options of the picklists the fields use, ``{lookup: options}``; a field whose list could not be loaded is left as plain text."""
        lookups = sorted({field["picklist"] for field in fields if field["picklist"]})
        with ThreadPoolExecutor(max_workers=READERS) as pool:   # one lookup per picklist, several at once
            loaded = {lookup: options for lookup, options in zip(lookups, pool.map(self.options, lookups)) if options}
        for field in fields:   # a list that could not be loaded leaves its field as plain text (the field dicts are ours: made by ``fields``)
            if field["picklist"] not in loaded:
                field["picklist"] = ""
        return loaded

    def grid_fields(self, base: str) -> Tuple[List[Field], str]:
        """The columns of the workspace's Grid tab, as ``fields`` gives fields: ``([column], error)``. A grid that cannot be read leaves the
        workspace usable; it only has no columns to pick."""
        return self.fields(base, f"views/{GRID_VIEW}/fields")

    def fields(self, base: str, path: str = "fields") -> Tuple[List[Field], str]:
        """The workspace's fields, without their picklist options, by title: ``([field], error)`` (see ``_field``).
        ``error`` says why they could not be read, and is "" when they were. ``path`` is the list under ``base`` to read."""
        try:
            data = self._client.get_json(f"{base}/{path}")
            if path != "fields":
                log_body(log, "fields of", data, f"{base}/{path}")   # how a grid is described is read from here: in a verbose log
        except (FmApiError, AuthError) as exc:
            log.warning("Could not load fields for %s/%s: %s", base, path, exc)
            return [], t("data.fm_fields_failed", reason=exc)
        fields = [_field(row, field_id) for row in rows_in(data, "fields") if (field_id := last_segment(row.get("__self__")))]
        fields.sort(key=lambda f: f["title"].lower())
        return fields, ""

    def filterable_fields(self, base: str) -> List[Field]:
        """The fields an item search can be filtered by: those shown on items and not computed. Raises ``FmApiError`` when they cannot be read."""
        fields, error = self.fields(base)
        if error:
            raise FmApiError(error)
        return [f for f in fields if f["shown"] and not f["computed"]]

    def options_page(self, lookup: str, offset: int, limit: int, text: str = "") -> Dict[str, Any]:
        """One page of a picklist: ``{"options": [{value, title}], "total", "raw"}``, narrowed to titles matching ``text``.

        ``raw`` is how many options the page held (where the next page starts)."""
        offset = max(0, whole(offset))
        data = self._client.get_json(f"{LOOKUPS}/{lookup}?offset={offset}&limit={whole(limit)}&filter={quote_plus(text.strip())}&asc={PICKLIST_ORDER}&desc=")
        rows = as_list(dig(data, "items"))
        total = whole(dig(data, "totalCount"))
        if rows:
            total = max(total, offset + len(rows))   # a total that lags behind what was just served would end the paging early
        return {"options": [_option(row) for row in dict_rows(rows) if row.get("link")], "total": total, "raw": len(rows)}

    def options(self, lookup: str) -> Options:
        """The options of one picklist; empty if it cannot be read."""
        try:
            rows = list(self._rows(lambda offset: f"{LOOKUPS}/{lookup}?offset={offset}&limit={OPTIONS_PAGE}&filter=&asc={PICKLIST_ORDER}&desc=", MAX_OPTIONS))
            return [_option(row) for row in rows if row.get("link")]
        except (FmApiError, AuthError) as exc:
            log.warning("Could not load picklist %s: %s", lookup, exc)
            return []
