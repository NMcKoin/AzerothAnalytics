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

# debugging statement to check if the access token is being retrieved correctly
if __name__ == "__main__":

    token = get_access_token()

    print(token)

# debugging statement to check if the item data is being retrieved correctly
if __name__ == "__main__":

    item = get_item(19019)

    print(item)
