import os
from urllib import response
import requests

from dotenv import load_dotenv

load_dotenv()

CLIENT_ID = os.getenv("CLIENT_ID")
CLIENT_SECRET = os.getenv("CLIENT_SECRET")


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

    results = []

    for item in data.get("results", []):

        item_data = item.get("data", {})

        results.append(
            {
                "id": item_data.get("id"),
                "name": item_data.get(
                    "name",
                    {}
                ).get("en_US"),
                "level": item_data.get("level"),
                "quality": item_data.get(
                    "quality",
                    {}
                ).get("type")
            }
        )

    return results


def get_item_name(item_id):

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



# Retrieves Item Icon Media for a given item ID from the Blizzard API
def get_item_media(item_id):

    token = get_access_token()

    response = requests.get(
        f"https://us.api.blizzard.com/data/wow/media/item/{item_id}",
        headers={
            "Authorization":
                f"Bearer {token}"
        },
        params={
            "namespace": "static-forever-us",
            "locale": "en_US"
        }
    )

    return response.json()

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

def get_all_forever_auctions():

    auction_houses = get_forever_auctions()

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

# debugging statement to check if the access token is being retrieved correctly
if __name__ == "__main__":

    token = get_access_token()

    print(token)

# debugging statement to check if the item data is being retrieved correctly
if __name__ == "__main__":

    item = get_item(19019)

    print(item)

# debugging statement to check if the search data is being retrieved correctly
if __name__ == "__main__":

    results = search_items("Thunderfury")

    print(results)



    