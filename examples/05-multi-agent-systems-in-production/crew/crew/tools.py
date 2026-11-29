# Chapter 1. The tools the finder agent can use.
# They are pretend: they look things up in the lists below, not on real travel websites.

import hashlib

FLIGHTS = {
    "Lisbon": [{"flight": "TP1351", "from": "London", "price": 89}],
    "Oslo": [{"flight": "SK806", "from": "London", "price": 112}],
    "Tokyo": [{"flight": "JL44", "from": "London", "price": 640}],
    "Rome": [{"flight": "AZ205", "from": "London", "price": 74}],
}

HOTELS = {
    "Lisbon": [{"name": "Casa do Rio", "price": 95}],
    "Oslo": [{"name": "Fjord Rooms", "price": 140}],
    "Tokyo": [{"name": "Hotel Sakura", "price": 120}],
    "Rome": [{"name": "Albergo Sole", "price": 88}],
}


def search_flights(to, **_):
    return FLIGHTS.get(to, [])


def search_hotels(city, **_):
    return HOTELS.get(city, [])


def book_hotel(hotel, nights, **_):
    # Spends real money in a real system, so a person must approve it first (Chapter 13).
    reference = "WF-" + hashlib.sha1(f"{hotel}-{nights}".encode()).hexdigest()[:6].upper()
    return {"hotel": hotel, "nights": nights, "reference": reference}


TOOLS = {"search_flights": search_flights, "search_hotels": search_hotels, "book_hotel": book_hotel}

# Tools that change something in the world. The crew stops and asks a person before using them.
NEEDS_APPROVAL = {"book_hotel"}
