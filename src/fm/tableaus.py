"""The views (tableaus) of a Fusion Manage workspace, and the rows of a view.

* ``GET /api/v3/workspaces/{id}/tableaus`` lists the views.
* ``GET /api/v3/workspaces/{id}/tableaus/{view}`` with the ``META`` type describes one: its columns in order, each with the filters it takes
  (and the filters applied to it). The same address without it gives the rows.
* ``PUT`` of that description to the same address saves it: the filters of a view are the ``appliedFilters`` of its columns
  (``{"matchRule": "ALL", "filters": [{"type": <filter type link>, "value": ...}]}``). A view is shared, so this changes it for everyone.
* ``POST`` to ``/api/v3/workspaces/{id}/tableaus`` makes a view (``{"name", "columns", "isDefault"}``; its address comes back in ``Location``).
* ``PUT`` of the description with a new ``name`` renames a view.
* ``DELETE`` of ``/api/v3/workspaces/{id}/tableaus/{view}`` deletes a view.
* ``GET /api/v3/workspaces/{id}/tableaus`` with the ``META`` type lists the fields a view can be filtered by, each with its title: the
  rows name their fields by id only, so these are the column titles.
* ``GET /api/v3/workspaces/{id}/tableaus/{view}?page=1&size=50`` gives the rows of a view, a page at a time.

The list of views is ``{"tableaus": [{"link", "title"}]}``; the fields a view can be filtered by come as a bare list; a view described is an
object with its ``name`` and ``columns``; a page of rows is ``{"total", "items": [{"item": {"link"}, "fields": [{"id", "value", "type"}]}]}``
(``dev/tableaus.md`` says what was seen of each). An answer that is not in the form described is an ``FmApiError``, not an empty list. An answer is
logged by its size only; its content goes into a verbose log (``log_body``).
"""

import html
import re
from collections import Counter
from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple

from ..core.i18n import t
from ..core.logging_setup import endpoint, get_logger, log_body
from ..core.shapes import as_dict, dict_rows, dig, rows_in, whole
from .client import WORKSPACES, FmApiError, FmClient, id_of, last_segment
from .item_view import IMAGE, load_image
from .items import display_text
from .pages import field_id, item_id_of
from .ttl_cache import TtlCache

log = get_logger("fm.tableaus")

META = "application/vnd.autodesk.plm.meta+json"   # asks for the description of a view, or the fields a view can show, and not the views or the rows
MAX_SIZE = 200
MATCH_RULES = ("ALL", "ANY")   # every filter must hold, or any one of them
MAX_FILTER_VALUE = 500
MAX_FILTERS = 20
MAX_COLUMNS = 100
MAX_VIEW_NAME = 30   # the longest name Fusion Manage keeps for a view
ANY_TAG = re.compile(r"</?[a-zA-Z][^>]*>")
FIELD_KEY = re.compile(r"views/\d+/fields/[^/]+$")
DIGITS = re.compile(r"[0-9]+")   # an id: ``str.isdigit`` takes other scripts' digits too
PICTURE_LINK = re.compile(r"/api/v[23]/workspaces/([0-9]+)/items/[0-9]+/field-values/[A-Z0-9_]+/image/[0-9]+")


def _view_of(row: Any) -> Dict[str, str]:
    """``{"id", "name"}`` of one entry of the list of views: the end of its ``link`` is the view's id and its ``title`` the name. Raises ``FmApiError``
    when it has neither."""
    entry = as_dict(row)
    view_id, name = last_segment(entry.get("link")), entry.get("title")
    if not DIGITS.fullmatch(view_id) or not isinstance(name, str) or not name:
        raise FmApiError(t("data.fm_views_unexpected"))
    return {"id": view_id, "name": name}


def parse_views(data: Any) -> List[Dict[str, str]]:
    """``[{"id", "name"}]`` of the answer that lists the views: an object whose ``tableaus`` each have a ``link`` and a ``title``. Views of one name
    are told apart by their id. Raises ``FmApiError`` when the answer is not that."""
    rows = as_dict(data).get("tableaus")
    if not isinstance(rows, list):
        raise FmApiError(t("data.fm_views_unexpected"))
    views = [_view_of(row) for row in rows]
    names = Counter(v["name"] for v in views)
    return [{**v, "name": f"{v['name']} ({v['id']})"} if names[v["name"]] > 1 else v for v in views]


def field_key(node: Any) -> str:
    """What names a field among all the workspace's: ``views/1/fields/TITLE`` (two sections can both have a ``TITLE``); the bare id if the link
    has no such tail."""
    match = FIELD_KEY.search(str(as_dict(node).get("__self__") or ""))
    return match.group(0) if match else field_id(node)


def _filters_of(entry: Dict[str, Any]) -> List[Dict[str, Any]]:
    """``[{"id", "name", "takes_value"}]``: the filters a column takes, as its ``applicableFilters`` list them (``id`` is the filter's link)."""
    return [{"id": str(f.get("link") or ""), "name": str(f.get("name") or ""), "takes_value": bool(f.get("allowValue"))}
            for f in dict_rows(entry.get("applicableFilters")) if f.get("link")]


def parse_available(data: Any) -> List[Dict[str, Any]]:
    """``[{"key", "title", "group", "multiple", "filters": [...]}]``: every field a view can be filtered by, as the answer that lists them gives
    them, by section (``group``) in the order Fusion Manage shows the sections."""
    found = []
    for entry in dict_rows(data):
        node = as_dict(entry.get("field"))
        key = field_key(node)
        if not key:
            continue
        group = as_dict(entry.get("group"))
        found.append({"key": key, "title": str(node.get("title") or key), "group": str(group.get("displayName") or group.get("name") or ""),
                      "order": whole(group.get("displayOrder")), "multiple": bool(entry.get("allowMultipleFilters")), "filters": _filters_of(entry)})
    found.sort(key=lambda f: f["order"])   # stable: the fields of a section stay in their order
    for f in found:
        del f["order"]
    return found


def parse_titles(data: Any) -> Dict[str, str]:
    """``{field id: title}`` from the answer that lists the fields a view can be filtered by (each entry holds a ``field``)."""
    titles = {}
    for entry in dict_rows(data):
        node = as_dict(entry.get("field"))
        key = field_id(node)
        if key and node.get("title"):
            titles[key] = str(node["title"])
    return titles


def _match_rule(applied: Dict[str, Any]) -> str:
    """How a column's filters combine, ``ALL`` or ``ANY``, as its ``appliedFilters`` say. A column with no filter has no rule (none, or an empty one),
    and reads as ``ALL``. Raises ``FmApiError`` for any other rule: the view cannot be shown as it is, and a save would write the wrong rule back."""
    rule = applied.get("matchRule")
    if rule is None or rule == "":
        return "ALL"
    if rule not in MATCH_RULES:
        raise FmApiError(t("data.fm_view_unexpected"))
    return rule


def parse_columns(definition: Dict[str, Any]) -> List[Dict[str, Any]]:
    """``[{"id", "key", "title", "multiple", "filters": [{"id", "name", "takes_value"}], "applied": {"match", "filters": [{"type", "value"}]}}]``:
    the columns of a view as ``definition`` (its description, with a list of ``columns``) gives them, in the order it shows them. ``multiple`` is
    whether the column takes more than one filter; ``id`` of a filter is its link, and ``type`` of an applied one is the link of the filter it uses.
    Raises ``FmApiError`` when a column's match rule is neither ``ALL`` nor ``ANY``."""
    entries = dict_rows(definition["columns"])
    found = []
    for entry in sorted(entries, key=lambda e: whole(e.get("displayOrder"))):
        node = as_dict(entry.get("field"))
        key = field_id(node)
        if not key:
            continue
        filters = _filters_of(entry)
        applied = as_dict(entry.get("appliedFilters"))
        match = _match_rule(applied)
        used = [{"type": str(f.get("type") or ""), "value": "" if f.get("value") is None else str(f.get("value"))}
                for f in dict_rows(applied.get("filters")) if f.get("type")]
        found.append({"id": key, "key": field_key(node), "title": str(node.get("title") or key), "multiple": bool(entry.get("allowMultipleFilters")), "filters": filters,
                      "applied": {"match": match, "filters": used}})
    return found


def _cells(row: Dict[str, Any], titles: Dict[str, str]) -> Dict[str, Any]:
    """``{column key: (title, text, kind, markup)}`` of one row, from its list of fields (named by ``id``; ``titles`` says what each is called).
    ``kind`` is ``image`` for a picture (``text`` is then its id), ``markup`` the formatted text of a field that holds
    HTML (a formula's badges and bars; it arrives escaped), else ``""``."""
    cells: Dict[str, Any] = {}
    for node in dict_rows(row.get("fields")):
        key = str(node.get("id") or "")
        if not key:
            continue
        text = display_text(node.get("value"))
        decoded = html.unescape(text)
        markup = decoded if ANY_TAG.search(decoded) else ""
        kind = "image" if dig(node, "type", "title") == IMAGE else "text"
        cells[key] = (titles.get(key, key), ANY_TAG.sub("", decoded) if markup else text, kind, markup)
    return cells


def parse_rows(data: Any, titles: Dict[str, str] = None) -> Dict[str, Any]:
    """``{"columns": [{"id", "title", "kind"}], "rows": [{"id", "cells": {column id: text}, "html": {column id: markup}}], "total", "raw"}`` of a page of a view.

    The columns are the ones the rows hold, in the order they first appear, named by ``titles`` (``{field id: title}``) where it has them. ``raw`` is how many rows the page held; ``total`` is as the
    answer counts them (0 when it says nothing). ``html`` holds only the cells that have formatting; the page shows it through its own sanitiser.
    Raises ``FmApiError`` when a row does not say which item it is."""
    node = as_dict(data)
    rows = rows_in(data, "items")
    columns: Dict[str, Dict[str, str]] = {}
    found = []
    for row in rows:
        cells = _cells(row, titles or {})
        for key, (title, _, kind, _) in cells.items():
            columns.setdefault(key, {"id": key, "title": title, "kind": kind})
        row_id = item_id_of(as_dict(row.get("item")))
        if not row_id:
            raise FmApiError(t("data.fm_row_no_item"))
        found.append({"id": row_id, "cells": {key: c[1] for key, c in cells.items()}, "html": {key: c[3] for key, c in cells.items() if c[3]}})
    total = whole(node.get("total"))
    return {"columns": list(columns.values()), "rows": found, "total": total, "raw": len(rows)}


def _entry_for(column_id: str, entries: List[Any], offered: Any) -> Dict[str, Any]:
    """The column of the view that ``column_id`` (a field key: two sections can both have a ``TITLE``, so a bare id would not name one) names. A
    field the view does not show yet is taken from ``offered`` (what ``offered()`` gives: read only if needed) and joins the view as its last column.
    Raises ``FmApiError`` when there is no such field."""
    for entry in dict_rows(entries):
        if column_id == field_key(as_dict(entry.get("field"))):
            return entry
    known = next((o for o in dict_rows(offered()) if field_key(as_dict(o.get("field"))) == column_id), None)
    if known is None:
        raise FmApiError("The view has no such column.")
    entry = {"field": known.get("field"), "displayOrder": max([whole(e.get("displayOrder")) for e in dict_rows(entries)] or [-1]) + 1,
             "allowMultipleFilters": bool(known.get("allowMultipleFilters")), "applicableFilters": known.get("applicableFilters") or []}
    entries.append(entry)
    return entry


def _chosen_filters(entry: Dict[str, Any], filters: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    """``filters`` as the column ``entry`` takes them (``{"type", "value"}``, no value where the filter takes none). Raises ``FmApiError`` when one is
    not a filter the column takes, lacks the value it needs, or the column takes one filter only and gets more."""
    takes = {f["id"]: f["takes_value"] for f in _filters_of(entry)}
    if len(filters) > 1 and not entry.get("allowMultipleFilters"):
        raise FmApiError("The column takes one filter only.")
    return [_chosen_filter(given, takes) for given in filters]


def _chosen_filter(given: Dict[str, Any], takes: Dict[str, bool]) -> Dict[str, str]:
    """``given`` (``{"type", "value"}``) as the column takes it. ``takes`` says, for each filter the column takes, whether it needs a value. Raises
    ``FmApiError`` when the column does not take the filter, the filter lacks its value, or the value is not text of at most ``MAX_FILTER_VALUE``."""
    kind, value = given.get("type"), given.get("value", "")
    if not isinstance(kind, str) or kind not in takes:
        raise FmApiError("The column does not take that filter.")
    if not isinstance(value, str) or len(value.strip()) > MAX_FILTER_VALUE:
        raise FmApiError("The filters are not understood.")
    value = value.strip()
    if takes[kind] and not value:
        raise FmApiError("A filter needs a value.")
    return {"type": kind, "value": value} if takes[kind] else {"type": kind}


def _understood_change(change: Any) -> Tuple[str, str, List[Dict[str, Any]]]:
    """``(column, match rule, filters)`` of one change of a view's filters, as the page sends it: ``{"column": a field key, "match": "ALL" or "ANY",
    "filters": [{"type", "value"}]}``. Raises ``FmApiError`` when it is anything else: a change that is not read as the page means it is not guessed at
    (reading a filter that is not an object as none would clear the column's filters on a view everyone shares)."""
    entry = as_dict(change)
    column, match, filters = entry.get("column"), entry.get("match"), entry.get("filters")
    if (not isinstance(column, str) or not column or match not in MATCH_RULES or not isinstance(filters, list) or len(filters) > MAX_FILTERS
            or not all(isinstance(f, dict) for f in filters)):
        raise FmApiError("The filters are not understood.")
    return column, match, filters


def _view_path(workspace_id: str, view_id: str) -> str:
    """The address of a view; its id goes into the address, so nothing but digits may be one."""
    if not DIGITS.fullmatch(view_id):
        raise FmApiError("The view is not a number.")
    return f"{WORKSPACES}/{workspace_id}/tableaus/{view_id}"


def _checked_name(name: Any) -> str:
    """``name`` trimmed. Raises ``FmApiError`` when it is not text, is empty or is longer than Fusion Manage keeps."""
    trimmed = name.strip() if isinstance(name, str) else ""
    if not trimmed or len(trimmed) > MAX_VIEW_NAME:
        raise FmApiError(f"A view needs a name of at most {MAX_VIEW_NAME} characters.")
    return trimmed


def _checked_columns(columns: Any) -> List[str]:
    """``columns`` when it is a list of one to ``MAX_COLUMNS`` keys. Raises ``FmApiError`` otherwise."""
    if not isinstance(columns, list) or not 0 < len(columns) <= MAX_COLUMNS or not all(isinstance(c, str) for c in columns):
        raise FmApiError("A view needs at least one column.")
    return columns


class TableauService:
    """Reads the views of a workspace and their rows through an ``FmClient``."""

    _meta = TtlCache()   # (tenant, workspace id) -> the answer that lists the fields a view can be filtered by; a workspace's fields rarely change

    def __init__(self, client: FmClient) -> None:
        self._client = client

    def _read(self, label: str, path: str, accept: str = "application/json") -> Any:
        data = self._client.get_json(path, accept)
        log.info("%s: GET %s answered (%d characters)", label, endpoint(path), len(str(data)))
        log_body(log, label, data, f"GET {endpoint(path)}")
        return data

    def _fields_meta(self, workspace_id: str) -> List[Any]:
        """The answer that lists the fields a view of the workspace can be filtered by, a list: read once, then kept (a field renamed in Fusion Manage
        shows when the kept answer expires). Raises ``FmApiError`` when it cannot be read or is not a list."""
        key = (self._client.tenant, workspace_id)
        cached = self._meta.get(key)
        if cached is not None:
            return cached
        data = self._read("Fields a view can be filtered by", f"{WORKSPACES}/{workspace_id}/tableaus", META)
        if not isinstance(data, list):
            raise FmApiError(t("data.fm_fields_unexpected"))
        return self._meta.put(key, data)

    def _definition(self, label: str, workspace_id: str, view_id: str) -> Dict[str, Any]:
        """The description of a view, read fresh: an object with its ``name`` and a list of ``columns``. Raises ``FmApiError`` when it cannot be read or
        is not that. A view is written back whole, so a description without them is not one to write back: the view would lose them."""
        definition = self._read(label, _view_path(workspace_id, view_id), META)
        if not isinstance(definition, dict) or not isinstance(definition.get("name"), str) or not isinstance(definition.get("columns"), list):
            raise FmApiError(t("data.fm_view_unexpected"))
        return definition

    def views(self, workspace_id: str) -> Dict[str, Any]:
        """``{"views": [{"id", "name"}]}``: the views of the workspace. Raises ``FmApiError`` when they cannot be read."""
        return {"views": parse_views(self._read("Views", f"{WORKSPACES}/{workspace_id}/tableaus"))}

    def _field_titles(self, workspace_id: str) -> Dict[str, str]:
        """``{field id: title}`` of the workspace's fields. Raises ``FmApiError`` when they cannot be read."""
        return parse_titles(self._fields_meta(workspace_id))

    def columns(self, workspace_id: str, view_id: str) -> Dict[str, Any]:
        """``{"columns": [...]}`` as ``parse_columns`` gives them: what a view shows, known before any of its rows are read. Raises ``FmApiError``."""
        return {"columns": parse_columns(self._definition("Columns of a view", workspace_id, view_id))}

    def available(self, workspace_id: str) -> Dict[str, Any]:
        """``{"fields": [...]}`` as ``parse_available`` gives them: everything a view of the workspace can be filtered by. Raises ``FmApiError``."""
        return {"fields": parse_available(self._fields_meta(workspace_id))}

    def save_view_filters(self, workspace_id: str, view_id: str, changes: List[Dict[str, Any]], columns: Any = None) -> Dict[str, Any]:
        """Make each change's ``filters`` (``[{"type", "value"}]``; none clears them) the filters of its column of the view, saving the view once,
        and answer its columns as ``columns`` does. A change is ``{"column", "match", "filters"}``. The view is read fresh and written back whole
        with only those columns changed. When ``columns`` (the keys of the columns to show, in order) is given the view shows exactly those, in
        that order, in the same save. Raises ``FmApiError`` when a filter is not one its column takes, a column is not one the workspace has, or
        the view cannot be read or saved; nothing is saved then."""
        base = _view_path(workspace_id, view_id)
        if not isinstance(changes, list) or len(changes) > MAX_COLUMNS:
            raise FmApiError("The filters are not understood.")
        if columns is not None:
            _checked_columns(columns)
        definition = self._definition("View to filter", workspace_id, view_id)
        for change in changes:
            column_id, match, filters = _understood_change(change)
            entry = _entry_for(column_id, definition["columns"], lambda: self._fields_meta(workspace_id))
            chosen = _chosen_filters(entry, filters)
            if chosen:
                entry["appliedFilters"] = {"matchRule": match, "filters": chosen}
            else:
                entry.pop("appliedFilters", None)
            log.info("Filters of column %s of view %s: %d chosen", column_id, view_id, len(chosen))
            log_body(log, "filters of", chosen, f"column {column_id} of view {view_id}")
        if columns is not None:
            self._arrange_columns(workspace_id, definition, columns)
        held = parse_columns(definition)   # before the PUT: a column that cannot be read stops the save, and is not told of after it
        self._client.send_json("PUT", base, definition, META)
        return {"columns": held}   # what was sent is what the view now holds

    def _arrange_columns(self, workspace_id: str, definition: Dict[str, Any], keys: List[str]) -> None:
        """Make the view's columns exactly ``keys``, in that order: a column not named goes (with its filters), one the view lacks joins from the
        fields the workspace offers. A view that was sorted stays sorted, by its first column if the sorted one went."""
        entries = definition["columns"]
        had_sort = any("sort" in e for e in dict_rows(entries))
        arranged = []
        for key in dict.fromkeys(keys):   # each once
            entry = _entry_for(key, entries, lambda: self._fields_meta(workspace_id))
            entry["displayOrder"] = len(arranged)
            entry.setdefault("visible", True)
            arranged.append(entry)
        if had_sort and not any("sort" in e for e in arranged):
            arranged[0]["sort"] = {"order": 0, "direction": "ASCENDING"}
        definition["columns"] = arranged

    def create_view(self, workspace_id: str, name: str, columns: List[str]) -> Dict[str, Any]:
        """Make a view called ``name`` that shows ``columns`` (field keys, as ``available`` gives them, in the order given) and answer ``{"id"}``.
        The view starts without filters (they are set on it afterwards). Raises ``FmApiError`` when the name or columns are not usable or Fusion
        Manage refuses."""
        name = _checked_name(name)
        columns = _checked_columns(columns)
        offered = {field_key(as_dict(o.get("field"))): o for o in dict_rows(self._fields_meta(workspace_id))}
        body_columns = []
        for key in dict.fromkeys(columns):   # each once, in the order chosen
            known = offered.get(key)
            if known is None:
                raise FmApiError("The workspace has no such column.")
            body_columns.append({"field": known.get("field"), "group": known.get("group"), "allowMultipleFilters": bool(known.get("allowMultipleFilters")),
                                 "applicableFilters": known.get("applicableFilters") or [], "displayOrder": len(body_columns), "visible": True})
        body_columns[0]["sort"] = {"order": 0, "direction": "ASCENDING"}   # Fusion Manage's own page sends a view sorted by its first column
        body = {"name": name, "columns": body_columns, "isDefault": False,
                "createdDate": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"}
        made = self._client.send_json("POST", f"{WORKSPACES}/{workspace_id}/tableaus", body, META)
        location = next((v for k, v in made.headers.items() if k.lower() == "location"), "")
        view_id = last_segment(location) or id_of(as_dict(made.data))
        log.info("A view made with %d columns: %s", len(body_columns), view_id)
        if not DIGITS.fullmatch(view_id):
            raise FmApiError(t("data.fm_view_made_no_id"))
        return {"id": view_id}

    def rename_view(self, workspace_id: str, view_id: str, name: str) -> Dict[str, Any]:
        """Give a view a new name (it is shared, so it changes for everyone) and answer ``{"id", "name"}``. The view is read fresh and written back
        whole with only its name changed. Raises ``FmApiError`` when the name is not usable or the view cannot be read or saved."""
        base = _view_path(workspace_id, view_id)
        name = _checked_name(name)
        definition = self._definition("View to rename", workspace_id, view_id)
        definition["name"] = name
        self._client.send_json("PUT", base, definition, META)
        log.info("View %s of workspace %s renamed", view_id, workspace_id)
        return {"id": view_id, "name": name}

    def delete_view(self, workspace_id: str, view_id: str) -> Dict[str, Any]:
        """Delete a view (it is shared, so it is gone for everyone) and answer ``{"id"}``. Raises ``FmApiError`` when Fusion Manage refuses."""
        self._client.send_json("DELETE", _view_path(workspace_id, view_id))
        log.info("View %s of workspace %s deleted", view_id, workspace_id)
        return {"id": view_id}

    def image(self, workspace_id: str, item_id: str, field: str, number: str) -> Dict[str, Any]:
        """``{"image": data uri}`` of the picture in an image field of an item ("" if it cannot be read). A view's rows give the picture's number,
        and the link is made from it. Raises ``FmApiError`` when the item, field or number is not named properly."""
        return self.picture(workspace_id, f"/api/v2/workspaces/{workspace_id}/items/{item_id}/field-values/{field}/image/{number}")

    def picture(self, workspace_id: str, link: str) -> Dict[str, Any]:
        """``{"image": data uri}`` of the picture at ``link``, which an item gave for one of its image fields (``/api/v2/workspaces/{ws}/items/{id}/
        field-values/{field}/image/{n}``). Only a picture of an item of this workspace is read. Raises ``FmApiError`` for any other link."""
        found = PICTURE_LINK.fullmatch(link)
        if not found or found.group(1) != workspace_id:
            raise FmApiError("The picture is not named properly.")
        return {"image": load_image(self._client, link)}

    def rows(self, workspace_id: str, view_id: str, page: int, size: int) -> Dict[str, Any]:
        """One page of a view, as ``parse_rows`` gives it: ``page`` is 1 or more and ``size`` from 1 to ``MAX_SIZE``. Raises ``FmApiError`` when
        either is not, or the page cannot be read."""
        base = _view_path(workspace_id, view_id)
        if not (isinstance(page, int) and page >= 1 and isinstance(size, int) and 1 <= size <= MAX_SIZE):
            raise FmApiError("The page asked for is not understood.")
        return parse_rows(self._read("Rows", f"{base}?page={page}&size={size}"), self._field_titles(workspace_id))
