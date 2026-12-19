import json
import pandas as pd
import os
import base64
import requests
from dotenv import load_dotenv

load_dotenv()

#.env file should contain the following variables:
spot_id = os.getenv("CLIENT_ID")
spot_secret = os.getenv("CLIENT_SECRET")
art_id = os.getenv("ARTIST_ID")

if not spot_id or not spot_secret or not art_id:
    raise ValueError("Missing required environment variables: CLIENT_ID, CLIENT_SECRET, or ARTIST_ID")

credential = f"{spot_id}:{spot_secret}".encode("ascii")
encoded_string = base64.b64encode(credential).decode("ascii")

#requesting access token from Spotify API
token_url = "https://accounts.spotify.com/api/token"
token_res = requests.post(
    token_url,
    headers={
        "Authorization": f"Basic {encoded_string}",
        "Content-Type": "application/x-www-form-urlencoded",
    },
    data={"grant_type": "client_credentials"},
    timeout=15
)

#validating the response and extracting the access token
token_res.raise_for_status()
if not token_res.ok:
    raise RuntimeError(f"Failed to obtain token. Error:{token_res.status_code} {token_res.text}")
access_token = token_res.json()["access_token"]
auth_header = {"Authorization": f"Bearer {access_token}"}

#getting artist information and albums from Spotify API
artist_res = requests.get(
    f"https://api.spotify.com/v1/artists/{art_id}",
    headers=auth_header,
    timeout=15
)

artist_res.raise_for_status()
artist = artist_res.json()

"""

# 2. Álbuns/singles públicos do artista
albums_res = requests.get(
    f"https://api.spotify.com/v1/artists/{art_id}/albums",
    headers=auth_header,
    timeout=15,
)
albums_res.raise_for_status()
albums = albums_res.json().get("items", [])

payload = {
    "id": artist.get("id"),
    "name": artist.get("name"),
    "genres": artist.get("genres", []),
    "popularity": artist.get("popularity"),
    "followers": artist.get("followers", {}).get("total"),
    "images": artist.get("images", []),
    "external_url": artist.get("external_urls", {}).get("spotify"),
    "albums": [
        {
            "id": item.get("id"),
            "name": item.get("name"),
            "album_type": item.get("album_type"),
            "release_date": item.get("release_date"),
            "total_tracks": item.get("total_tracks"),
            "external_url": item.get("external_urls", {}).get("spotify"),
        }
        for item in albums
    ],
}

os.makedirs("data", exist_ok=True)
with open("data/spotify.json", "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, indent=2)

print("Salvo em data/spotify.json")
"""