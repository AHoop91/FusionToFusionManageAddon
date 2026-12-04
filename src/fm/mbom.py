"""Find the manufacturing bills of materials (MBOM) of a design: the items of the Items workspace that were made from it.

A design can have several MBOM items, and their item numbers differ, so the number cannot find them. Each carries the design's lineage id
in the derived field ``COMPONENT_LINEAGE_URN`` and its asset id in ``COMPONENT_ASSET_URN`` (see "Lineage and asset ID fields" in the
configuration help), so a search on both returns every one. It returns each version of an item, so the search is limited to the working
version. It is a v1 search: the v3 search takes no ``:`` in a term, and a lineage id has two.

The lineage id is the design's (the Data Model gives it). The asset id is not in the Data Model: it is read from the design's record in the
Components workspace, which Fusion Manage keeps for the design (see ``ComponentService.asset``).
"""

from typing import Dict, List

from ..config.workspace_models import ITEM_ASSET_FIELD, ITEM_LINEAGE_FIELD, ITEMS_KIND, KINDS_BY_ID
from ..core.i18n import t
from ..core.logging_setup import get_logger
from .client import WORKSPACES, FmApiError, FmClient
from .components import LINEAGE, ComponentService
from .v1_search import DESCRIPTOR_TAB, IS, IS_TRUE, LIFECYCLE, Field, Filter, Sort, V1SearchService
from .v3_search import LATEST, ItemFinder, number_key
from .workspace import WorkspaceService
from .workspace_schema import layout_of_fields, missing_fields

log = get_logger("fm.mbom")

DESCRIPTOR_FIELD = "DESCRIPTOR"   # the item's title: what the list of MBOM items shows
WORKING_FIELD = "WORKING"   # on the Lifecycle tab: the working version of an item


MISSING_MARK = "[missing-fields:{ids}] "   # starts the message of ``MbomFieldsMissing``; the pages read the ids from it (``shared/js/setup-error.js``)


class MbomFieldsMissing(FmApiError):
    """The search for the items of a design failed because the Items workspace no longer has the fields it is made on: someone changed or removed them
    in Fusion Manage after the workspace was set up. ``fields`` are the ids that are gone."""

    def __init__(self, fields: List[str]) -> None:
        super().__init__(MISSING_MARK.format(ids=",".join(fields)) + t("data.mbom_fields_missing", fields=", ".join(fields)))
        self.fields = fields


class MbomService:
    """Finds the MBOM items of a design through an ``FmClient``. Call from a worker thread; a failed search raises."""

    def __init__(self, client: FmClient) -> None:
        self._client = client

    def number_taken(self, workspace_id: str, number: str) -> bool:
        """Whether an item of the workspace already has this item number (whatever its version), so a new MBOM cannot take it. A failed search
        raises: it is not "free"."""
        wanted = number.strip().lower()
        return any(number_key(hit["descriptor"]) == wanted for hit in ItemFinder(self._client, LATEST).search(workspace_id, number))

    def of_component(self, workspace_id: str, record_link: str, number_field: str) -> List[Dict[str, str]]:
        """The items of the workspace made from the component whose record in the Components workspace is at ``record_link``: ``find`` with the
        lineage id read from that record (its Lineage URN), as the component may be a design of its own, not the open one. Raises ``FmApiError``
        when the record has no design or no asset id, or the search fails."""
        lineage, asset = ComponentService(self._client).identity(record_link)   # one read of the record
        return self._search(workspace_id, lineage, asset, number_field)

    def find(self, workspace_id: str, lineage: str, record_link: str, number_field: str) -> List[Dict[str, str]]:
        """The items of the workspace made from the design with this lineage id and the asset id of its Components record (both must match),
        as ``{"id", "number", "descriptor"}`` in the order the search gives them. Only the working version of each item is searched for.

        ``record_link`` is the API link of the design's record in the Components workspace, where the asset id is read. ``number_field`` is the
        id of the field that holds the item number (the field the ``item_number`` source is mapped to). Raises ``FmApiError`` with the reason
        when ``lineage`` is not a lineage id, the record has no asset id or the search fails: a failed search is not "no MBOM"."""
        if not LINEAGE.fullmatch(lineage):
            raise FmApiError(t("data.fm_bad_lineage"))
        return self._search(workspace_id, lineage, ComponentService(self._client).asset(record_link), number_field)

    def _search(self, workspace_id: str, lineage: str, asset: str, number_field: str) -> List[Dict[str, str]]:
        """The search ``find`` and ``of_component`` make, for a lineage id and an asset id already known."""
        log.info("Looking for the MBOM items of workspace %s with %s=%s and %s=%s", workspace_id, ITEM_LINEAGE_FIELD, lineage, ITEM_ASSET_FIELD, asset)
        fields = [Field(ITEM_LINEAGE_FIELD), Field(ITEM_ASSET_FIELD), Field(number_field), Field(DESCRIPTOR_FIELD, DESCRIPTOR_TAB)]
        filters = [Filter(ITEM_LINEAGE_FIELD, IS, lineage), Filter(ITEM_ASSET_FIELD, IS, asset), Filter(WORKING_FIELD, IS_TRUE, "", LIFECYCLE)]
        try:
            rows = V1SearchService(self._client).rows(workspace_id, fields, [Sort(ITEM_LINEAGE_FIELD)], filters)
        except FmApiError as exc:
            gone = self._gone(workspace_id)
            if gone:
                raise MbomFieldsMissing(gone) from exc
            raise
        return [{"id": row.dms_id, "number": row.values.get(number_field, ""), "descriptor": row.values.get(DESCRIPTOR_FIELD, "")} for row in rows]

    def _gone(self, workspace_id: str) -> List[str]:
        """Which of the fields the Items workspace needs (its schema, which names the two the search is made on) it no longer has: none when it has them
        all, or its fields cannot be read, when the failure is the search's own and is reported as it is."""
        fields, error = WorkspaceService(self._client).fields(f"{WORKSPACES}/{workspace_id}")
        if error:
            return []
        return missing_fields(KINDS_BY_ID[ITEMS_KIND].schema, layout_of_fields(fields))
