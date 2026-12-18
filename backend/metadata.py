# --------------------------------------------------
# Populate Item Metadata
#
# Purpose:
# Cache item names, icons, and classifications.
#
# Features:
# - Create missing metadata
# - Update incomplete metadata
# - Preserve existing cached information
# - Retrieve item classes and subclasses
# - Blizzard API as primary metadata source
# - TheWoWDB fallback for unavailable items
# - Save classification names independently of IDs
# - Resolve classification IDs from cached records
# - Handle API errors and rate limits
# - Skip unavailable items
# - Process configurable batches
# - Support resumable pagination
# --------------------------------------------------

# --------------------------------------------------
# Imports
# --------------------------------------------------

import time
import requests

from database import SessionLocal
from functools import lru_cache
from datetime import datetime, timedelta
from models import (
    MarketSnapshot,
    ItemMetadata
)

from blizzard import (
    get_item_name,
    get_item_media,
    get_access_token
)




# --------------------------------------------------
# Extract Item Classification
#
# Purpose:
# Extract item class and subclass information
# from Blizzard's metadata response.
#
# Features:
# - Retrieve numeric classification IDs
# - Retrieve English classification names
# - Handle missing classification fields
# - Support localized Blizzard responses
# --------------------------------------------------

def extract_item_classification(item_data):

    classification = {
        "item_class_id": None,
        "item_class_name": None,
        "item_subclass_id": None,
        "item_subclass_name": None
    }

    if not isinstance(item_data, dict):
        return classification

    # ----------------------------------------------
    # Retrieve Classification Data
    # ----------------------------------------------

    item_class = item_data.get(
        "item_class",
        {}
    )

    item_subclass = item_data.get(
        "item_subclass",
        {}
    )

    # ----------------------------------------------
    # Extract Classification Names
    # ----------------------------------------------

    def extract_name(value):

        if isinstance(value, str):
            return value.strip() or None

        if isinstance(value, dict):
            name = (
                value.get("en_US")
                or value.get("en_GB")
            )

            if isinstance(name, str):
                return name.strip() or None

        return None

    # ----------------------------------------------
    # Extract Item Class
    # ----------------------------------------------

    if isinstance(item_class, dict):

        classification["item_class_id"] = (
            item_class.get("id")
        )

        classification["item_class_name"] = (
            extract_name(
                item_class.get("name")
            )
        )

    # ----------------------------------------------
    # Extract Item Subclass
    # ----------------------------------------------

    if isinstance(item_subclass, dict):

        classification["item_subclass_id"] = (
            item_subclass.get("id")
        )

        classification["item_subclass_name"] = (
            extract_name(
                item_subclass.get("name")
            )
        )

    return classification



# --------------------------------------------------
# Resolve Ambiguous Weapon Subclasses
#
# Purpose:
# Resolve weapon subclasses that share the
# same name in Blizzard's classification API.
#
# Features:
# - Distinguish one-handed and two-handed weapons
# - Use verified weapon subclass IDs
# - Validate IDs against Blizzard's reference
# - Preserve unresolved classifications
# --------------------------------------------------

def resolve_ambiguous_weapon_subclass(
    class_name,
    subclass_name,
    blizzard_classifications
):

    # ----------------------------------------------
    # Validate Input
    # ----------------------------------------------

    if not (
        isinstance(class_name, str)
        and isinstance(subclass_name, str)
    ):
        return None

    if class_name.strip().casefold() != "weapon":
        return None

    # ----------------------------------------------
    # Known Weapon Subclass Mappings
    # ----------------------------------------------

    weapon_subclass_ids = {
        "one-handed axe": (0, "axe"),
        "two-handed axe": (1, "axe"),
        "one-handed mace": (4, "mace"),
        "two-handed mace": (5, "mace"),
        "one-handed sword": (7, "sword"),
        "two-handed sword": (8, "sword")
    }

    key = subclass_name.strip().casefold()

    mapping = weapon_subclass_ids.get(key)

    if mapping is None:
        return None

    subclass_id, blizzard_name = mapping

    # ----------------------------------------------
    # Verify Against Blizzard's Reference
    # ----------------------------------------------

    weapon_class = blizzard_classifications.get(
        "weapon"
    )

    if not weapon_class:
        return None

    if weapon_class.get("id") != 2:
        return None

    official_subclasses = (
        weapon_class["subclasses"].get(
            blizzard_name,
            []
        )
    )

    for subclass in official_subclasses:

        if subclass.get("id") == subclass_id:

            return subclass_id

    # ----------------------------------------------
    # Leave Unverified IDs Unresolved
    # ----------------------------------------------

    return None





# --------------------------------------------------
# Retrieve Blizzard Item Classifications
#
# Purpose:
# Build a reference of item classes and subclasses
# directly from Blizzard's WoW Forever API.
#
# Features:
# - Retrieve all available item classes
# - Retrieve subclasses for each class
# - Preserve official numeric IDs
# - Identify ambiguous subclass names
# - Cache successful results
# - Avoid guessing classification IDs
# --------------------------------------------------

@lru_cache(maxsize=1)
def get_blizzard_classifications():

    token = get_access_token()

    base_url = (
        "https://us.api.blizzard.com/data/wow"
    )

    headers = {
        "Authorization": f"Bearer {token}"
    }

    params = {
        "namespace": "static-forever-us",
        "locale": "en_US"
    }

    classifications = {}

    # ----------------------------------------------
    # Retrieve Item Class Index
    # ----------------------------------------------

    response = requests.get(
        f"{base_url}/item-class/index",
        headers=headers,
        params=params,
        timeout=15
    )

    response.raise_for_status()

    data = response.json()

    if not isinstance(data, dict):
        raise ValueError(
            "Invalid Blizzard classification response."
        )

    # ----------------------------------------------
    # Process Available Classes
    # ----------------------------------------------

    for item_class in data.get(
        "item_classes",
        []
    ):

        class_id = item_class.get("id")
        class_name = item_class.get("name")

        if (
            not isinstance(class_id, int)
            or not isinstance(class_name, str)
            or not class_name.strip()
        ):
            continue

        class_name = class_name.strip()

        print(
            f"Retrieving classifications: "
            f"{class_name} ({class_id})"
        )

        # ------------------------------------------
        # Retrieve Class Subclasses
        # ------------------------------------------

        response = requests.get(
            f"{base_url}/item-class/{class_id}",
            headers=headers,
            params=params,
            timeout=15
        )

        response.raise_for_status()

        class_data = response.json()

        if not isinstance(class_data, dict):
            raise ValueError(
                f"Invalid response for class {class_id}"
            )

        if class_data.get("id") != class_id:
            raise ValueError(
                f"Classification ID mismatch: {class_id}"
            )

        subclasses = {}

        for subclass in class_data.get(
            "item_subclasses",
            []
        ):

            subclass_id = subclass.get("id")
            subclass_name = subclass.get("name")

            if (
                not isinstance(subclass_id, int)
                or not isinstance(subclass_name, str)
                or not subclass_name.strip()
            ):
                continue

            subclass_name = subclass_name.strip()

            # Preserve duplicate names because
            # different subclasses may share a name.

            key = subclass_name.casefold()

            subclasses.setdefault(
                key,
                []
            ).append(
                {
                    "id": subclass_id,
                    "name": subclass_name
                }
            )

        # ------------------------------------------
        # Save Class Reference
        # ------------------------------------------

        classifications[
            class_name.casefold()
        ] = {
            "id": class_id,
            "name": class_name,
            "subclasses": subclasses
        }

    print(
        f"Blizzard classification reference loaded: "
        f"{len(classifications)} classes."
    )

    return classifications



# --------------------------------------------------
# Populate Item Metadata
#
# Purpose:
# Cache item names, icons, and classifications.
#
# Features:
# - Create missing metadata
# - Update incomplete metadata
# - Preserve existing cached information
# - Retrieve item classes and subclasses
# - Blizzard API as primary metadata source
# - TheWoWDB fallback for unavailable items
# - Save classification names independently of IDs
# - Resolve IDs using Blizzard's classification API
# - Resolve ambiguous weapon subclasses
# - Repair cached classifications without API calls
# - Fall back to verified cached classifications
# - Handle API errors and rate limits
# - Retry temporary external API failures
# - Preserve pagination after temporary failures
# - Track successful external metadata lookups
# - Apply cooldown to repeated external requests
# - Skip unavailable items
# - Process configurable batches
# - Support resumable pagination
# --------------------------------------------------

def populate_metadata(
    after_item_id: int = 0
):

    db = SessionLocal()

    created = 0
    updated = 0
    skipped = 0
    errors = 0
    not_found = 0
    processed = 0

    fallback_success = 0
    fallback_failed = 0
    unresolved_classifications = 0

    # ----------------------------------------------
    # Configuration
    # ----------------------------------------------

    MAX_ITEMS = 100
    BATCH_SIZE = 500

    EXTERNAL_REQUEST_DELAY = 0.55
    EXTERNAL_TIMEOUT = 15
    MAX_EXTERNAL_ATTEMPTS = 3

    EXTERNAL_LOOKUP_COOLDOWN_DAYS = 7

    last_item_id = max(0, after_item_id)

    stopped_early = False
    scan_complete = False

    # ----------------------------------------------
    # Classification References
    # ----------------------------------------------

    classification_lookup = {}
    blizzard_classifications = {}

    # ==============================================
    # Resolve Classification IDs
    #
    # Purpose:
    # Resolve numeric IDs from classification
    # names using official Blizzard references
    # and verified cached mappings.
    # ==============================================

    def resolve_classification_ids(
        class_name,
        subclass_name,
        current_class_id=None,
        current_subclass_id=None
    ):

        class_id = current_class_id
        subclass_id = current_subclass_id

        if not isinstance(class_name, str):
            return class_id, subclass_id

        class_name = class_name.strip()

        if not class_name:
            return class_id, subclass_id

        if isinstance(subclass_name, str):
            subclass_name = subclass_name.strip()
        else:
            subclass_name = None

        # ------------------------------------------
        # Resolve Official Class ID
        # ------------------------------------------

        official_class = (
            blizzard_classifications.get(
                class_name.casefold()
            )
        )

        if official_class:

            if class_id is None:
                class_id = official_class["id"]

        # ------------------------------------------
        # Resolve Official Subclass ID
        # ------------------------------------------

        if (
            official_class
            and subclass_name
            and subclass_id is None
        ):

            official_subclasses = (
                official_class["subclasses"].get(
                    subclass_name.casefold(),
                    []
                )
            )

            if len(official_subclasses) == 1:

                subclass_id = (
                    official_subclasses[0]["id"]
                )

        # ------------------------------------------
        # Resolve Ambiguous Weapon Subclasses
        # ------------------------------------------

        if (
            subclass_id is None
            and subclass_name
        ):

            resolved_id = (
                resolve_ambiguous_weapon_subclass(
                    class_name,
                    subclass_name,
                    blizzard_classifications
                )
            )

            if resolved_id is not None:
                subclass_id = resolved_id

        # ------------------------------------------
        # Fall Back to Cached Classification IDs
        # ------------------------------------------

        if (
            subclass_name
            and (
                class_id is None
                or subclass_id is None
            )
        ):

            key = (
                class_name.casefold(),
                subclass_name.casefold()
            )

            matching_ids = (
                classification_lookup.get(
                    key,
                    set()
                )
            )

            if len(matching_ids) == 1:

                cached_class_id, cached_subclass_id = (
                    next(iter(matching_ids))
                )

                # Ensure the cached class agrees
                # with the official class reference.

                class_matches = (
                    official_class is None
                    or official_class["id"]
                    == cached_class_id
                )

                if class_matches:

                    if class_id is None:
                        class_id = cached_class_id

                    if subclass_id is None:

                        # Verify subclass name and ID
                        # when official references exist.

                        if official_class:

                            candidates = (
                                official_class[
                                    "subclasses"
                                ].get(
                                    subclass_name.casefold(),
                                    []
                                )
                            )

                            subclass_matches = any(
                                entry["id"]
                                == cached_subclass_id
                                for entry in candidates
                            )

                        else:
                            subclass_matches = True

                        if subclass_matches:

                            subclass_id = (
                                cached_subclass_id
                            )

        return class_id, subclass_id

    # ==============================================
    # Main Metadata Processing
    # ==============================================

    try:

        # ------------------------------------------
        # Load Official Blizzard Classifications
        # ------------------------------------------

        try:

            blizzard_classifications = (
                get_blizzard_classifications()
            )

            print(
                "Official Blizzard classifications loaded."
            )

        except Exception as e:

            print(
                "Unable to load Blizzard classifications: "
                f"{e}"
            )

            blizzard_classifications = {}

        # ------------------------------------------
        # Build Cached Classification Lookup
        # ------------------------------------------

        cached_classifications = (
            db.query(
                ItemMetadata.item_class_name,
                ItemMetadata.item_class_id,
                ItemMetadata.item_subclass_name,
                ItemMetadata.item_subclass_id
            )
            .filter(
                ItemMetadata.item_class_name.isnot(None),
                ItemMetadata.item_class_id.isnot(None),
                ItemMetadata.item_subclass_name.isnot(None),
                ItemMetadata.item_subclass_id.isnot(None)
            )
            .distinct()
            .all()
        )

        for row in cached_classifications:

            if not (
                row.item_class_name
                and row.item_subclass_name
            ):
                continue

            key = (
                row.item_class_name.strip().casefold(),
                row.item_subclass_name.strip().casefold()
            )

            ids = (
                row.item_class_id,
                row.item_subclass_id
            )

            classification_lookup.setdefault(
                key,
                set()
            ).add(ids)

        print(
            f"Cached classification mappings: "
            f"{len(classification_lookup)}"
        )

        # ==========================================
        # Process Metadata Batches
        # ==========================================

        while processed < MAX_ITEMS:

            # --------------------------------------
            # Retrieve Limited Item IDs
            # --------------------------------------

            item_ids = (
                db.query(MarketSnapshot.item_id)
                .filter(
                    MarketSnapshot.item_id > last_item_id
                )
                .distinct()
                .order_by(
                    MarketSnapshot.item_id
                )
                .limit(BATCH_SIZE)
                .all()
            )

            if not item_ids:

                scan_complete = True
                break

            # --------------------------------------
            # Process Each Item
            # --------------------------------------

            for item in item_ids:

                if processed >= MAX_ITEMS:
                    break

                item_id = item.item_id

                # Preserve the previous cursor
                # until processing succeeds or
                # the item is safely skipped.

                previous_cursor = last_item_id

                existing = (
                    db.query(ItemMetadata)
                    .filter(
                        ItemMetadata.item_id == item_id
                    )
                    .first()
                )

                # ----------------------------------
                # Check Existing Metadata
                # ----------------------------------

                if existing:

                    needs_name = (
                        not existing.item_name
                        or existing.item_name
                        == f"Item {item_id}"
                    )

                    needs_icon = (
                        not existing.item_icon
                    )

                    needs_classification = (
                        existing.item_class_id is None
                        or existing.item_subclass_id is None
                        or not existing.item_class_name
                        or not existing.item_subclass_name
                    )

                    # ----------------------------------
                    # Skip Complete Metadata
                    # ----------------------------------

                    if not (
                        needs_name
                        or needs_icon
                        or needs_classification
                    ):

                        skipped += 1
                        last_item_id = item_id
                        continue

                else:

                    needs_name = True
                    needs_icon = True
                    needs_classification = True

                processed += 1

                print(
                    f"Processing Item {item_id} "
                    f"({processed}/{MAX_ITEMS})"
                )

                # ==================================
                # Local Classification Repair
                #
                # Purpose:
                # Resolve missing numeric IDs
                # without external API requests
                # when descriptive metadata
                # is already cached.
                #
                # Features:
                # - Resolve available IDs locally
                # - Preserve existing classifications
                # - Save partial classification repair
                # - Continue checking missing fields
                # ==================================

                locally_updated = False

                if (
                    existing
                    and needs_classification
                    and existing.item_class_name
                ):

                    class_id, subclass_id = (
                        resolve_classification_ids(
                            existing.item_class_name,
                            existing.item_subclass_name,
                            existing.item_class_id,
                            existing.item_subclass_id
                        )
                    )

                    changed = False

                    # ----------------------------------
                    # Save Missing Class ID
                    # ----------------------------------

                    if (
                        existing.item_class_id is None
                        and class_id is not None
                    ):

                        existing.item_class_id = class_id
                        changed = True

                    # ----------------------------------
                    # Save Missing Subclass ID
                    # ----------------------------------

                    if (
                        existing.item_subclass_id is None
                        and subclass_id is not None
                    ):

                        existing.item_subclass_id = subclass_id
                        changed = True

                    # ----------------------------------
                    # Save Local Repairs
                    # ----------------------------------

                    if changed:

                        try:

                            db.commit()

                            updated += 1
                            locally_updated = True

                            print(
                                f"Item {item_id}: "
                                "Cached classification IDs updated."
                            )

                        except Exception as e:

                            db.rollback()
                            errors += 1

                            print(
                                f"Classification Save Error "
                                f"{item_id}: {e}"
                            )

                            stopped_early = True
                            last_item_id = previous_cursor
                            break

                    # ----------------------------------
                    # Recheck Classification Status
                    # ----------------------------------

                    needs_classification = (
                        existing.item_class_id is None
                        or existing.item_subclass_id is None
                        or not existing.item_class_name
                        or not existing.item_subclass_name
                    )

                    # ----------------------------------
                    # Skip Fully Repaired Metadata
                    # ----------------------------------

                    if not (
                        needs_name
                        or needs_icon
                        or needs_classification
                    ):

                        if not locally_updated:
                            skipped += 1

                        print(
                            f"Item {item_id}: "
                            "Classification complete."
                        )

                        last_item_id = item_id
                        continue

                    if needs_classification:

                        print(
                            f"Item {item_id}: "
                            "Local classification repair "
                            "incomplete."
                        )

                # ==================================
                # External Lookup Cooldown
                #
                # Purpose:
                # Avoid repeated external requests
                # for classifications that were
                # recently checked.
                #
                # Incomplete classifications may
                # be checked again after seven days.
                # ==================================

                if (
                    existing
                    and not needs_name
                    and not needs_icon
                    and needs_classification
                    and existing.last_external_lookup is not None
                ):

                    next_lookup = (
                        existing.last_external_lookup
                        + timedelta(
                            days=EXTERNAL_LOOKUP_COOLDOWN_DAYS
                        )
                    )

                    if datetime.utcnow() < next_lookup:

                        if not locally_updated:
                            skipped += 1

                        print(
                            f"Item {item_id}: "
                            "External metadata recently checked. "
                            "Skipping until cooldown expires."
                        )

                        last_item_id = item_id
                        continue

                # ==================================
                # Default Metadata
                # ==================================

                name = (
                    existing.item_name
                    if existing and existing.item_name
                    else f"Item {item_id}"
                )

                icon = (
                    existing.item_icon
                    if existing
                    else None
                )

                classification = {
                    "item_class_id": None,
                    "item_class_name": None,
                    "item_subclass_id": None,
                    "item_subclass_name": None
                }

                blizzard_not_found = False
                external_used = False
                external_failed = False
                temporary_failure = False

                # ==================================
                # Blizzard Metadata Lookup
                # ==================================

                if needs_name or needs_classification:

                    try:

                        item_data = get_item_name(
                            item_id
                        )

                        if isinstance(item_data, dict):

                            retrieved_name = (
                                item_data.get("name")
                            )

                            if (
                                needs_name
                                and isinstance(
                                    retrieved_name,
                                    str
                                )
                                and retrieved_name.strip()
                            ):

                                name = retrieved_name.strip()

                            classification = (
                                extract_item_classification(
                                    item_data
                                )
                            )

                        elif isinstance(item_data, str):

                            if (
                                needs_name
                                and item_data.strip()
                            ):

                                name = item_data.strip()

                    # ----------------------------------
                    # Handle Blizzard HTTP Errors
                    # ----------------------------------

                    except requests.exceptions.HTTPError as e:

                        status = (
                            e.response.status_code
                            if e.response is not None
                            else None
                        )

                        if status == 404:

                            blizzard_not_found = True

                            print(
                                f"Item {item_id}: "
                                "Blizzard returned 404. "
                                "Trying TheWoWDB."
                            )

                        else:

                            errors += 1

                            print(
                                f"Blizzard API Error "
                                f"{item_id}: {e}"
                            )

                            if (
                                status == 429
                                or (
                                    status is not None
                                    and status >= 500
                                )
                            ):

                                stopped_early = True
                                last_item_id = previous_cursor
                                break

                            # Non-retryable HTTP errors
                            # are skipped for this scan.

                            last_item_id = item_id
                            continue

                    except Exception as e:

                        errors += 1

                        print(
                            f"Item Lookup Error "
                            f"{item_id}: {e}"
                        )

                        stopped_early = True
                        last_item_id = previous_cursor
                        break

                # ==================================
                # TheWoWDB Metadata Fallback
                # ==================================

                if blizzard_not_found:

                    external_data = None

                    # ----------------------------------
                    # Retry Temporary API Failures
                    # ----------------------------------

                    for attempt in range(
                        1,
                        MAX_EXTERNAL_ATTEMPTS + 1
                    ):

                        try:

                            response = requests.get(
                                (
                                    "https://thewowdb.com/api/v1/"
                                    f"forever/item/{item_id}"
                                ),
                                timeout=EXTERNAL_TIMEOUT
                            )

                            time.sleep(
                                EXTERNAL_REQUEST_DELAY
                            )

                            response.raise_for_status()

                            external_data = response.json()
                            break

                        except requests.exceptions.HTTPError as e:

                            status = (
                                e.response.status_code
                                if e.response is not None
                                else None
                            )

                            # An unavailable item is not
                            # a temporary connection failure.

                            if status == 404:

                                external_failed = True
                                fallback_failed += 1
                                not_found += 1

                                print(
                                    f"Item {item_id}: "
                                    "Not found in either API."
                                )

                                break

                            # Stop on rate limits and
                            # server-side availability errors.

                            if (
                                status == 429
                                or (
                                    status is not None
                                    and status >= 500
                                )
                            ):

                                temporary_failure = True

                                print(
                                    f"Item {item_id}: "
                                    f"External API status {status}. "
                                    "Stopping batch."
                                )

                                break

                            external_failed = True
                            fallback_failed += 1
                            errors += 1

                            print(
                                f"External API Error "
                                f"{item_id}: {e}"
                            )

                            break

                        except (
                            requests.exceptions.Timeout,
                            requests.exceptions.ConnectionError
                        ) as e:

                            print(
                                f"Item {item_id}: "
                                f"External attempt "
                                f"{attempt}/{MAX_EXTERNAL_ATTEMPTS} "
                                f"failed: {e}"
                            )

                            if attempt < MAX_EXTERNAL_ATTEMPTS:

                                retry_delay = (
                                    2 ** attempt
                                )

                                print(
                                    f"Retrying in "
                                    f"{retry_delay} seconds..."
                                )

                                time.sleep(
                                    retry_delay
                                )

                            else:

                                temporary_failure = True

                        except (
                            requests.exceptions.RequestException,
                            ValueError
                        ) as e:

                            external_failed = True
                            fallback_failed += 1
                            errors += 1

                            print(
                                f"External Lookup Error "
                                f"{item_id}: {e}"
                            )

                            break

                    # ----------------------------------
                    # Preserve Cursor on Temporary Errors
                    # ----------------------------------

                    if temporary_failure:

                        errors += 1
                        stopped_early = True
                        last_item_id = previous_cursor

                        print(
                            f"Item {item_id}: "
                            "Temporary API failure. "
                            "Cursor preserved for retry."
                        )

                        break

                    if external_failed:

                        last_item_id = item_id
                        continue

                    # ----------------------------------
                    # Validate External Response
                    # ----------------------------------

                    if not isinstance(
                        external_data,
                        dict
                    ):

                        errors += 1
                        stopped_early = True
                        last_item_id = previous_cursor

                        print(
                            f"Item {item_id}: "
                            "Invalid external response."
                        )

                        break

                    if (
                        external_data.get("id") != item_id
                        or external_data.get("version") != "forever"
                        or external_data.get("kind") != "item"
                    ):

                        errors += 1
                        stopped_early = True
                        last_item_id = previous_cursor

                        print(
                            f"Item {item_id}: "
                            "External metadata validation failed."
                        )

                        break

                    external_used = True

                    # ----------------------------------
                    # Retrieve Item Name
                    # ----------------------------------

                    external_name = (
                        external_data.get("name")
                    )

                    if (
                        needs_name
                        and isinstance(
                            external_name,
                            str
                        )
                        and external_name.strip()
                    ):

                        name = external_name.strip()

                    # ----------------------------------
                    # Retrieve Item Icon
                    # ----------------------------------

                    external_icon = (
                        external_data.get("icon_url")
                    )

                    if (
                        needs_icon
                        and isinstance(
                            external_icon,
                            str
                        )
                        and external_icon.startswith(
                            "https://"
                        )
                    ):

                        icon = external_icon

                    # ==================================
                    # Classification Resolution
                    # ==================================

                    class_name = (
                        external_data.get("item_type")
                    )

                    subclass_name = (
                        external_data.get("item_subtype")
                    )

                    if needs_classification:

                        # ----------------------------------
                        # Save Classification Names
                        # ----------------------------------

                        if (
                            isinstance(class_name, str)
                            and class_name.strip()
                        ):

                            classification[
                                "item_class_name"
                            ] = class_name.strip()

                        if (
                            isinstance(subclass_name, str)
                            and subclass_name.strip()
                        ):

                            classification[
                                "item_subclass_name"
                            ] = subclass_name.strip()

                        # ----------------------------------
                        # Resolve Names from Existing Record
                        # ----------------------------------

                        resolved_class_name = (
                            classification[
                                "item_class_name"
                            ]
                            or (
                                existing.item_class_name
                                if existing
                                else None
                            )
                        )

                        resolved_subclass_name = (
                            classification[
                                "item_subclass_name"
                            ]
                            or (
                                existing.item_subclass_name
                                if existing
                                else None
                            )
                        )

                        # ----------------------------------
                        # Resolve Numeric IDs
                        # ----------------------------------

                        class_id, subclass_id = (
                            resolve_classification_ids(
                                resolved_class_name,
                                resolved_subclass_name,
                                (
                                    existing.item_class_id
                                    if existing
                                    else None
                                ),
                                (
                                    existing.item_subclass_id
                                    if existing
                                    else None
                                )
                            )
                        )

                        classification[
                            "item_class_id"
                        ] = class_id

                        classification[
                            "item_subclass_id"
                        ] = subclass_id

                        if (
                            class_id is None
                            or subclass_id is None
                        ):

                            unresolved_classifications += 1

                            print(
                                f"Item {item_id}: "
                                "Classification partially resolved."
                            )

                        else:

                            print(
                                f"Item {item_id}: "
                                "Classification IDs resolved."
                            )

                    fallback_success += 1

                    print(
                        f"Item {item_id}: "
                        "TheWoWDB metadata retrieved."
                    )

                # ==================================
                # Retrieve Missing Icon
                # ==================================

                if needs_icon and not icon:

                    try:

                        media_data = get_item_media(
                            item_id
                        )

                        for asset in media_data.get(
                            "assets",
                            []
                        ):

                            if asset.get("key") == "icon":

                                icon = asset.get(
                                    "value"
                                )

                                break

                    except Exception as e:

                        errors += 1

                        print(
                            f"Media Error "
                            f"{item_id}: {e}"
                        )

                # ==================================
                # Insert or Update Metadata
                # ==================================

                try:

                    # ----------------------------------
                    # Validate Available Metadata
                    # ----------------------------------

                    has_valid_name = (
                        isinstance(name, str)
                        and bool(name.strip())
                        and name != f"Item {item_id}"
                    )

                    has_new_classification = any(
                        value is not None
                        for value in classification.values()
                    )

                    if (
                        not existing
                        and not has_valid_name
                        and not icon
                        and not has_new_classification
                    ):

                        print(
                            f"Item {item_id}: "
                            "No usable metadata to save."
                        )

                        last_item_id = item_id
                        continue

                    # ----------------------------------
                    # Create or Reuse Record
                    # ----------------------------------

                    if existing:

                        metadata = existing

                    else:

                        metadata = ItemMetadata(
                            item_id=item_id
                        )

                        db.add(metadata)

                    # ----------------------------------
                    # Preserve Existing Fields
                    # ----------------------------------

                    changed = not bool(existing)

                    if (
                        needs_name
                        and has_valid_name
                        and metadata.item_name != name
                    ):

                        metadata.item_name = name
                        changed = True

                    if (
                        needs_icon
                        and icon
                        and metadata.item_icon != icon
                    ):

                        metadata.item_icon = icon
                        changed = True

                    # ----------------------------------
                    # Save Available Classifications
                    #
                    # Purpose:
                    # Save classification names and IDs
                    # independently.
                    #
                    # Preserve existing values when
                    # either API omits a field.
                    # ----------------------------------

                    for field, value in classification.items():

                        if value is None:
                            continue

                        current_value = getattr(
                            metadata,
                            field
                        )

                        if (
                            current_value is None
                            or current_value == ""
                        ):

                            setattr(
                                metadata,
                                field,
                                value
                            )

                            changed = True

                    # ----------------------------------
                    # Record External Lookup
                    #
                    # Purpose:
                    # Remember successful external lookups
                    # even when no metadata changes occur.
                    #
                    # Failed API requests are not cached.
                    # ----------------------------------

                    if external_used:

                        metadata.last_external_lookup = (
                            datetime.utcnow()
                        )

                    # ----------------------------------
                    # Save Changes
                    # ----------------------------------

                    if changed or external_used:

                        db.commit()

                        if changed:

                            if existing:

                                # Avoid counting an item twice
                                # when local repair and external
                                # retrieval both update it.

                                if not locally_updated:
                                    updated += 1

                            else:
                                created += 1

                            print(
                                f"Item {item_id}: "
                                "Metadata saved successfully."
                            )

                        else:

                            if not locally_updated:
                                skipped += 1

                            print(
                                f"Item {item_id}: "
                                "No metadata changes required."
                            )

                            if external_used:

                                print(
                                    f"Item {item_id}: "
                                    "External lookup timestamp updated."
                                )

                    else:

                        db.rollback()

                        if not locally_updated:
                            skipped += 1

                        print(
                            f"Item {item_id}: "
                            "No metadata changes required."
                        )

                    if external_used:

                        print(
                            f"Item {item_id}: "
                            "Metadata source: TheWoWDB"
                        )

                    # Advance cursor after successful
                    # processing or unchanged metadata.

                    last_item_id = item_id

                except Exception as e:

                    db.rollback()
                    errors += 1
                    stopped_early = True
                    last_item_id = previous_cursor

                    print(
                        f"Metadata Save Error "
                        f"{item_id}: {e}"
                    )

                    break

            # --------------------------------------
            # Handle Early Batch Termination
            # --------------------------------------

            if stopped_early:
                break

    finally:

        db.close()

    # ==============================================
    # Return Batch Results
    # ==============================================

    return {
        "created": created,
        "updated": updated,
        "already_cached": skipped,
        "processed": processed,
        "not_found": not_found,
        "errors": errors,
        "fallback_success": fallback_success,
        "fallback_failed": fallback_failed,
        "unresolved_classifications": (
            unresolved_classifications
        ),
        "next_after_item_id": last_item_id,
        "stopped_early": stopped_early,
        "scan_complete": scan_complete,
        "message": "Metadata batch complete"
    }
