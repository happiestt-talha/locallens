import re
from typing import List

CITY_KEYWORDS = {
    "Lahore": ["lahore", "lhr", "lahori", "لاہور"],
    "Karachi": ["karachi", "khi", "karachian", "کراچی"],
    "Islamabad": ["islamabad", "isb", "اسلام آباد"],
    "Peshawar": ["peshawar", "پشاور"],
    "Quetta": ["quetta", "کوئٹہ"],
    "Rawalpindi": ["rawalpindi", "pindi", "راولپنڈی"],
    "Multan": ["multan", "ملتان"],
    "Faisalabad": ["faisalabad", "فیصل آباد"],
    "Sialkot": ["sialkot", "سیالکوٹ"],
    "Gujranwala": ["gujranwala", "گوجرانویلہ"],
    "Hyderabad": ["hyderabad", "حیدرآباد"],
    "Sukkur": ["sukkur", "سکھر"],
    "Larkana": ["larkana", "لڑکانہ"],
    "Mirpur": ["mirpur", "میرپور"],
    "Muzaffarabad": ["muzaffarabad", "موزفراہ"],
    "Abbottabad": ["abbottabad", "ابوٹ آباد"],
    "Mardan": ["mardan", "مردان"],
    "Swat": ["swat", "سوات"],
    "Dera Ghazi Khan": ["dera ghazi khan", "dgk", "دیرہ غازی خان"],
    "Bahawalpur": ["bahawalpur", "بہاولپور"],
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
            # Use word boundaries to avoid partial matches
            if re.search(rf"\b{re.escape(alias)}\b", normalized_text):
                if city not in detected:
                    detected.append(city)
                break

    return detected or ["national"]
