import os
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
            "namespace": "static-us",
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
            "namespace": "static-us",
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

def get_commodities():

    token = get_access_token()

    response = requests.get(
        "https://us.api.blizzard.com/data/wow/auctions/commodities",
        headers={
            "Authorization": f"Bearer {token}"
        },
        params={
            "namespace": "dynamic-us",
            "locale": "en_US"
        }
    )

    return response.json()

def get_item_name(item_id):

    token = get_access_token()

    response = requests.get(
        f"https://us.api.blizzard.com/data/wow/item/{item_id}",
        headers={
            "Authorization": f"Bearer {token}"
        },
        params={
            "namespace": "static-us",
            "locale": "en_US"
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

# debugging statement to check if the commodities data is being retrieved correctly
if __name__ == "__main__":

    data = get_commodities()

    print(data["auctions"][:5])  # Print first 5 commodities for brevity