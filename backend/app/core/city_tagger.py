import re
from typing import List

CITY_KEYWORDS = {
    "Lahore": ["lahore", "lhr"],
    "Karachi": ["karachi", "khi"],
    "Islamabad": ["islamabad", "isb"],
    "Peshawar": ["peshawar"],
    "Quetta": ["quetta"],
    "Rawalpindi": ["rawalpindi", "pindi"],
    "Multan": ["multan"],
    "Faisalabad": ["faisalabad"],
    "Sialkot": ["sialkot"],
    "Gujranwala": ["gujranwala"],
    "Hyderabad": ["hyderabad"],
    "Sukkur": ["sukkur"],
    "Larkana": ["larkana"],
    "Mirpur": ["mirpur"],
    "Muzaffarabad": ["muzaffarabad"],
    "Abbottabad": ["abbottabad"],
    "Mardan": ["mardan"],
    "Swat": ["swat"],
    "Dera Ghazi Khan": ["dera ghazi khan"],
    "Bahawalpur": ["bahawalpur"],
}


def detect_cities(text: str) -> List[str]:
    """Detect Pakistani city names or aliases in the provided text.

    Returns a list of canonical city names, or ["national"] when none are found.
    """
    if not text:
        return ["national"]

    normalized_text = text.lower()
    detected: List[str] = []

    for city, aliases in CITY_KEYWORDS.items():
        for alias in aliases:
            if re.search(rf"\b{re.escape(alias)}\b", normalized_text):
                detected.append(city)
                break

    return detected or ["national"]
