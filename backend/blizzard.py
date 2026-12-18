import os
from urllib import response
import requests

from database import SessionLocal
from models import ItemMetadata

from dotenv import load_dotenv

load_dotenv()

CLIENT_ID = os.getenv("CLIENT_ID")
CLIENT_SECRET = os.getenv("CLIENT_SECRET")
# Cache Blizzard Items
ITEM_NAME_CACHE = {}
# Cache Blizzard Media
ITEM_MEDIA_CACHE = {}
# --------------------------------------------------
# Blizzard Access Token
#
# Purpose:
# Retrieves an OAuth access token from Blizzard.
#
# Used By:
# Every Blizzard API request in this file.
# --------------------------------------------------
def get_access_token():

    response = requests.post(
        "https://oauth.battle.net/token",
        auth=(CLIENT_ID, CLIENT_SECRET),
        data={
            "grant_type": "client_credentials"
        }
    )

    token_data = response.json()

    return token_data["access_token"]

# --------------------------------------------------
# Item Lookup
#
# Purpose:
# Retrieves detailed item information from
# Blizzard using an item ID.
#
# Used By:
# Item inspection and testing.
# --------------------------------------------------
def get_item(item_id):

    token = get_access_token()

    response = requests.get(
        f"https://us.api.blizzard.com/data/wow/item/{item_id}",
        headers={
            "Authorization": f"Bearer {token}"
        },
        params={
            "namespace": "static-forever-us",
            "locale": "en_US"
        }
    )

    return response.json()
# --------------------------------------------------
# Item Search
#
# Purpose:
# Searches Blizzard item data using a text query.
#
# Returns:
# - Item ID
# - Item Name
# - Item Level
# - Item Quality
# - Item Icon
#
# Used By:
# React search page.
# --------------------------------------------------
def search_items(search_term):

    token = get_access_token()

    response = requests.get(
        "https://us.api.blizzard.com/data/wow/search/item",
        headers={
            "Authorization": f"Bearer {token}"
        },
        params={
            "namespace": "static-forever-us",
            "locale": "en_US",
            "name.en_US": search_term
        }
    )

    data = response.json()

    db = SessionLocal()

    results = []

    for item in data.get("results", []):

        item_data = item.get(
            "data",
            {}
        )

        item_id = item_data.get(
            "id"
        )

        metadata = (
            db.query(
                ItemMetadata
            )
            .filter(
                ItemMetadata.item_id
                == item_id
            )
            .first()
        )

        icon = None

        if metadata:

            icon = (
                metadata.item_icon
            )

        results.append(
            {

                "id":
                    item_id,

                "name":
                    item_data.get(
                        "name",
                        {}
                    ).get(
                        "en_US"
                    ),

                "level":
                    item_data.get(
                        "level"
                    ),

                "quality":
                    item_data.get(
                        "quality",
                        {}
                    ).get(
                        "type"
                    ),

                "icon":
                    icon

            }
        )

    db.close()

    return results

# --------------------------------------------------
# Item Name Lookup
#
# Purpose:
# Retrieves complete item metadata from Blizzard.
#
# Features:
# - Item name lookup
# - Item classification data
# - Response caching
# - HTTP error handling
# - Request timeout protection
#
# Used By:
# Market Explorer
# Tracked Auctions
# Dashboard displays
# Metadata Population
# --------------------------------------------------

def get_item_name(item_id):

    # Return cached metadata if available.
    if item_id in ITEM_NAME_CACHE:

        return ITEM_NAME_CACHE[item_id]

    token = get_access_token()

    try:

        response = requests.get(
            f"https://us.api.blizzard.com/data/wow/item/{item_id}",
            headers={
                "Authorization": f"Bearer {token}"
            },
            params={
                "namespace": "static-forever-us",
                "locale": "en_US"
            },
            timeout=15
        )

        # Raise an exception for HTTP errors.
        response.raise_for_status()

        data = response.json()

        # Cache only successful responses.
        ITEM_NAME_CACHE[item_id] = data

        return data

    except requests.exceptions.RequestException as e:

        print(
            f"Item Lookup Error "
            f"{item_id}: {e}"
        )

        raise


# --------------------------------------------------
# Item Media Lookup
#
# Purpose:
# Retrieves item icons from Blizzard.
#
# Features:
# - Item media retrieval
# - Response caching
# - HTTP error handling
# - Request timeout protection
#
# Used By:
# Dashboard displays
# Market Explorer
# Metadata Population
# --------------------------------------------------

def get_item_media(item_id):

    # Return cached media if available.
    if item_id in ITEM_MEDIA_CACHE:

        return ITEM_MEDIA_CACHE[item_id]

    token = get_access_token()

    try:

        response = requests.get(
            f"https://us.api.blizzard.com/data/wow/media/item/{item_id}",
            headers={
                "Authorization": f"Bearer {token}"
            },
            params={
                "namespace": "static-forever-us",
                "locale": "en_US"
            },
            timeout=15
        )

        # Raise an exception for HTTP errors.
        response.raise_for_status()

        data = response.json()

        # Cache only successful responses.
        ITEM_MEDIA_CACHE[item_id] = data

        return data

    except requests.exceptions.RequestException as e:

        print(
            f"Item Media Error "
            f"{item_id}: {e}"
        )

        raise

    
# --------------------------------------------------
# Ruleset Index
#
# Purpose:
# Retrieves all available WoW rulesets from
# Blizzard.
#
# Used By:
# Realm discovery and testing.
# --------------------------------------------------
def get_rulesets():

    token = get_access_token()

    response = requests.get(
        "https://us.api.blizzard.com/data/wow/ruleset/index",
        headers={
            "Authorization":
                f"Bearer {token}"
        },
        params={
            "namespace": "dynamic-forever-us",
            "locale": "en_US"
        }
    )

    return response.json()


# --------------------------------------------------
# Forever PvP Ruleset
#
# Purpose:
# Retrieves metadata for the Forever PvP ruleset.
#
# Used By:
# Realm validation.
# --------------------------------------------------
def get_forever_pvp():

    token = get_access_token()

    response = requests.get(
        "https://us.api.blizzard.com/data/wow/ruleset/1",
        headers={
            "Authorization":
                f"Bearer {token}"
        },
        params={
            "namespace":
                "dynamic-forever-us",
            "locale":
                "en_US"
        }
    )

    return response.json()


# --------------------------------------------------
# Forever Auction Houses
#
# Purpose:
# Retrieves the list of available auction houses
# for the Forever realm.
#
# Used By:
# Auction collection pipeline.
# --------------------------------------------------
def get_forever_auctions():

    token = get_access_token()

    response = requests.get(
        "https://us.api.blizzard.com/data/wow/ruleset/1/auctions/",
        headers={
            "Authorization":
                f"Bearer {token}"
        },
        params={
            "namespace":
                "dynamic-forever-us",
            "locale":
                "en_US"
        }
    )

    return response.json()


# --------------------------------------------------
# Unified Forever Auction Collection
#
# Purpose:
# Collects all auction and commodity listings
# across every Forever auction house.
#
# Commodity listings and traditional auctions
# are merged into a single dataset.
#
# Used By:
# collect_auctions()
# --------------------------------------------------
def get_all_forever_auctions():

    auction_houses = get_forever_auctions()

    # Merge all auction house data into a
    # single collection for analytics.
    all_auctions = []

    for house in auction_houses["auctions"]:

        print(
            f"Checking AH {house['id']}"
        )

        house_data = (
            get_forever_auction_house(
                house["id"]
            )
        )

        print(
            house_data.keys()
        )

        # collect normal auctions
        if "auctions" in house_data:

            all_auctions.extend(
                house_data["auctions"]
            )

            print(
                f"AH {house['id']} auctions:"
                f" {len(house_data['auctions'])}"
            )

        # check commodity endpoint
        if "commodities" in house_data:

            commodity_data = (
                get_forever_commodities(
                    house["id"]
                )
            )

            print(
                f"AH {house['id']} commodity keys:"
            )

            print(
                commodity_data.keys()
            )

            # future-proof:
            if "auctions" in commodity_data:

                print(
                    f"AH {house['id']} commodities:"
                    f" {len(commodity_data['auctions'])}"
                )

                all_auctions.extend(
                    commodity_data["auctions"]
                )

            elif "commodities" in commodity_data:

                print(
                    f"AH {house['id']} commodities:"
                    f" {len(commodity_data['commodities'])}"
                )

                all_auctions.extend(
                    commodity_data["commodities"]
                )

    return {
        "auctions":
            all_auctions
    }


# --------------------------------------------------
# Auction House Data
#
# Purpose:
# Retrieves all auction listings for a
# specific auction house.
#
# Used By:
# Unified auction collector.
# --------------------------------------------------
def get_forever_auction_house(
    auction_house_id
):

    token = get_access_token()

    response = requests.get(
        f"https://us.api.blizzard.com/data/wow/ruleset/1/auctions/{auction_house_id}",
        headers={
            "Authorization":
                f"Bearer {token}"
        },
        params={
            "namespace":
                "dynamic-forever-us",
            "locale":
                "en_US"
        }
    )

    return response.json()


# --------------------------------------------------
# Commodity Listings
#
# Purpose:
# Retrieves all commodity listings for a
# specific auction house.
#
# Used By:
# Commodity integration pipeline.
# --------------------------------------------------
def get_forever_commodities(
    auction_house_id
):

    token = get_access_token()

    response = requests.get(
        f"https://us.api.blizzard.com/data/wow/ruleset/1/auctions/{auction_house_id}/commodities",

        headers={
            "Authorization":
                f"Bearer {token}"
        },

        params={
            "namespace":
                "dynamic-forever-us",
            "locale":
                "en_US"
        }
    )

    return response.json()


# --------------------------------------------------
# Local Testing
#
# Purpose:
# Allows Blizzard API functions to be tested
# directly from this file.
# --------------------------------------------------

if __name__ == "__main__":
    # debugging statement to check if the access token is being retrieved correctly
    token = get_access_token()
    print(token)
    # debugging statement to check if the item data is being retrieved correctly
    item = get_item(19019)
    print(item)
    # debugging statement to check if the search data is being retrieved correctly
    results = search_items("Thunderfury")
    print(results)



    