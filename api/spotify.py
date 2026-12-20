import json
import pandas as pd
import os
import base64
import requests
from dotenv import load_dotenv

load_dotenv(override=True)

spot_id = os.getenv("CLIENT_ID")
spot_secret = os.getenv("CLIENT_SECRET")
art_id = os.getenv("ARTIST_ID")

if not all([spot_id, spot_secret, art_id]):
    raise ValueError("Missing required environment variables")

credential = f"{spot_id}:{spot_secret}".encode("ascii")
encoded_string = base64.b64encode(credential).decode("ascii")

#requesting access token from Spotify API 
token_res = requests.post(
    "https://accounts.spotify.com/api/token",
    headers={
        "Authorization": f"Basic {encoded_string}",
        "Content-Type": "application/x-www-form-urlencoded",
    },
    data={"grant_type": "client_credentials"},
    timeout=15
)
token_res.raise_for_status()
access_token = token_res.json().get("access_token")
if not access_token:
    raise RuntimeError("Failed to obtain access token from Spotify API")
auth_header = {"Authorization": f"Bearer {access_token}"}

#getting artist information and albums from Spotify API
artist_res = requests.get(
    f"https://api.spotify.com/v1/artists/{art_id}",
    headers=auth_header,
    timeout=15
)
artist_res.raise_for_status()
artist = artist_res.json()

albums = []
url = f"https://api.spotify.com/v1/artists/{art_id}/albums"
params = {"include_groups": "album", "market": "BR", "limit": 10}

while url:
    album_res = requests.get(url, headers=auth_header, params=params, timeout=15)
    album_res.raise_for_status()
    data = album_res.json()
    albums.extend(data.get("items", []))
    url = data.get("next")
    params = None  # 'next' já contém a query string completa

payload = {
    "id": artist.get("id"),
    "name": artist.get("name"),
    "images": artist.get("images", []),
    "total_albums": len(albums),
    "external_url": artist.get("external_urls", {}).get("spotify"),
    "albums": [
        {
            "id": item.get("id"),
            "name": item.get("name"),
            "images": item.get("images", []),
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