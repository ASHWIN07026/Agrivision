"""Compare published observations without inferring demand from price alone."""
from datetime import datetime
from app.services.market_service import get_market_price

def observation_date(value):
    return datetime.strptime(value, "%d/%m/%Y").date() if "/" in value else datetime.fromisoformat(value).date()

def analyze_market(crop, state=None, district=None, market=None):
    data = get_market_price(crop, state=state, district=district, market=market, limit=100)
    groups = {}
    for record in data["records"]:
        key = (record["state"], record["district"], record["market"], record.get("variety"))
        groups.setdefault(key, []).append(record)
    comparisons = []
    for key, records in groups.items():
        records.sort(key=lambda r: observation_date(r["arrival_date"]))
        first, last = records[0], records[-1]
        distinct_dates = len({observation_date(r["arrival_date"]) for r in records})
        change = last["modal_price"] - first["modal_price"] if distinct_dates >= 2 else None
        comparisons.append({"state": key[0], "district": key[1], "market": key[2], "variety": key[3],
                            "latest": last, "observations": records, "change_inr_per_quintal": change,
                            "trend": "insufficient_data" if change is None else "rising" if change > 0 else "falling" if change < 0 else "stable"})
    comparisons.sort(key=lambda x: x["latest"]["modal_price"], reverse=True)
    return {"status": data["status"], "source": data["source"], "comparisons": comparisons,
            "source_url": data.get("source_url"), "retrieved_at": data.get("retrieved_at"),
            "notice": "Comparison uses available published observations only. Price changes do not establish demand. Transport costs and profits are not estimated."}
