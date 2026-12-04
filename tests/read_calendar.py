"""Independent, strict reader for the RFC 5545 subset exercised by the fixture."""
from datetime import datetime, timedelta
import json
import re
import sys


def read_calendar(data):
    physical = data.split(b"\r\n")
    if physical.pop() != b"":
        raise ValueError("Missing final CRLF")
    lines = []
    for raw in physical:
        if not 1 <= len(raw) <= 75 or b"\r" in raw or b"\n" in raw:
            raise ValueError("Invalid physical line")
        line = raw.decode("utf-8", errors="strict")
        if line.startswith((" ", "\t")):
            lines[-1] += line[1:]
        else:
            lines.append(line)

    stack, events, header = [], [], {}
    for line in lines:
        property_name, value = line.split(":", 1)
        if property_name == "BEGIN":
            if (stack, value) not in [([], "VCALENDAR"), (["VCALENDAR"], "VEVENT")]:
                raise ValueError("Unexpected component")
            stack.append(value)
            if value == "VEVENT":
                events.append({})
        elif property_name == "END":
            if stack.pop() != value:
                raise ValueError("Unbalanced component")
        elif stack == ["VCALENDAR"]:
            if property_name in header:
                raise ValueError("Duplicate calendar property")
            header[property_name] = value
        elif stack == ["VCALENDAR", "VEVENT"]:
            event = events[-1]
            name, _, parameter = property_name.partition(";")
            if name in event:
                raise ValueError("Duplicate event property")
            if name in {"DTSTART", "DTEND"} and parameter == "VALUE=DATE":
                value = datetime.strptime(value, "%Y%m%d").date().isoformat()
            elif name == "DTSTAMP" and not parameter:
                value = datetime.strptime(value, "%Y%m%dT%H%M%S%z").isoformat()
            elif name in {"UID", "SUMMARY", "DESCRIPTION", "LOCATION"} and not parameter:
                escapes = {"n": "\n", "N": "\n", "\\": "\\", ",": ",", ";": ";"}
                value = re.sub(r"\\(.)", lambda match: escapes[match[1]], value)
            else:
                raise ValueError("Unexpected event property")
            event[name] = value
        else:
            raise ValueError("Property outside a component")

    if stack or header.get("VERSION") != "2.0" or not header.get("PRODID") or not events:
        raise ValueError("Invalid calendar")
    for event in events:
        start = datetime.fromisoformat(event["DTSTART"]).date()
        end = datetime.fromisoformat(event["DTEND"]).date()
        if end - start != timedelta(days=1) or not {"UID", "DTSTAMP", "SUMMARY"} <= event.keys():
            raise ValueError("Invalid all-day event")
    return events


if __name__ == "__main__":
    print(json.dumps(read_calendar(sys.stdin.buffer.read())))
