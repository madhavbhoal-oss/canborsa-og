"""Builds test/fixture.xlsx mirroring the real layout of the Creator Analytics tab
(other content above, headers on row 512, members from row 513, placeholder rows at the end).
All names are invented demo data."""
import random, json, sys
from openpyxl import Workbook

random.seed(7)
names = ["Nova Reyes","Kairo Lane","Mira Okafor","Dax Solano","Ivy Chen","Rohan Mehta","Zara Quinn","Leo Varga",
 "Ayla Demir","Theo Park","Sana Iqbal","Felix Moreau","Juno Hart","Arjun Rao","Lina Sato","Omar Haddad",
 "Elena Voss","Kenji Mori","Priya Nair","Marco Bellini","Tess Avery","Yusuf Kaya","Nia Brooks","Hugo Lindqvist",
 "Rhea Kapoor","Caleb Stone","Isla Moon","Vikram Joshi","Maya Torres","Owen Price","Sofia Lima","Aiden Cole"]

members = []
for n in names:
    posts = random.randint(4, 120)
    views = posts * random.randint(800, 9000)
    likes = int(views * random.uniform(0.01, 0.05))
    video = random.randint(0, posts // 6)
    qrt = random.randint(0, posts // 3)
    spaces = random.randint(0, 8)
    replies = random.randint(5, 400)
    bms = random.randint(0, 250)
    pts = posts*10 + views//1000 + likes//20 + video*25 + qrt*5 + spaces*40 + replies*2 + bms*3
    handle = n.lower().replace(" ", "_")[:15]
    members.append([None, n, "@" + handle, posts, views, likes, video, qrt, spaces, pts, None, replies, bms])

total = sum(m[9] for m in members)
members.sort(key=lambda m: -m[9])
for i, m in enumerate(members):
    m[0] = i + 1
    m[10] = m[9] / total

wb = Workbook()
wb.active.title = "OG Roster"
wb.create_sheet("Content Submissions"); wb.create_sheet("Points Settings")
ws = wb.create_sheet("Creator Analytics")
ws["A1"] = "Creator Analytics — raw submissions above, leaderboard below"
for r in range(3, 500, 7):
    ws.cell(row=r, column=1, value=f"submission {r}")
headers = ["Rank","OG Member","X Username","Total Posts","Total Views","Total Likes","Video Content","Quote RT",
           "X Spaces","Total Points","Contribution Weight","Total Replies","Total Bookmarks"]
for c, h in enumerate(headers, 1):
    ws.cell(row=512, column=c, value=h)
r = 513
for m in members:
    for c, v in enumerate(m, 1):
        cell = ws.cell(row=r, column=c, value=v)
        if c == 11: cell.number_format = "0.00%"
    r += 1
# placeholder rows that must be excluded
for ph in [["", "", "", 0,0,0,0,0,0,0,0,0,0], [None, "-", "-"], [None, "#N/A", ""], [None, "", "@"], [None, "OG Member", "X Username"]]:
    for c, v in enumerate(ph, 1):
        ws.cell(row=r, column=c, value=v)
    r += 1

out = sys.argv[1] if len(sys.argv) > 1 else "test/fixture.xlsx"
wb.save(out)
json.dump({"expected": [[m[0], m[1], m[2].lstrip("@"), m[9]] for m in members]}, open(out.replace(".xlsx", ".expected.json"), "w"))
print("wrote", out, len(members), "members")
