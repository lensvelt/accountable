"""The sample data: an invented company that sells equipment and software to other companies.

Names and notes are written by hand. Dates are worked out from today with a fixed random seed,
so the same day always gives the same data. `python -m backend.seed` replaces everything in the
local copy, and `python -m backend.seed --shared` in the team's shared data.
"""

import sys
from datetime import date, datetime, time, timedelta
from itertools import cycle, pairwise
from random import Random
from typing import Any

from sqlalchemy import Connection

from backend import clock
from backend.config import Settings, SettingsMissing
from backend.crm.tables import (
    CLOSED_STAGES,
    OPEN_STAGES,
    STAGE_CHANGE,
    STAGES,
    activities,
    contacts,
    deals,
    organizations,
)
from backend.db import Database, DatabaseProblem, metadata, prepare, read_address

# They can sign in to the local copy: `stand-in/people.json` has the same emails.
COLLEAGUES = ("nina.hart@example.com", "sam.okoye@example.com", "tessa.vale@example.com")

# Name | industry | notes
ORGANIZATIONS = """
Halden Freight|Logistics|Runs 140 trucks from three depots. Decisions go through operations first.
Marlow Supply|Wholesale|Two warehouses. Busiest from September to December, so avoid go-lives then.
Ashgrove Manufacturing|Manufacturing|Makes pump housings. Plant visits need two days' notice and safety shoes.
Brightwater Health|Healthcare|Group of nine clinics. The privacy review adds about three weeks to any project.
Juniper Retail|Retail|28 stores. Budgets reset in February.
Solway Energy|Energy|Solar and wind sites across four states.
Kestrel Education|Education|Training centers in six cities. Prefers work to happen between terms.
Orchard Biotech|Biotechnology|Lab work is regulated, so every change needs a written validation plan.
Calder Construction|Construction|Commercial builds. Site managers choose their own tools within a set budget.
Larkfield Hotels|Hospitality|14 hotels. Each general manager signs off work at their own site.
Pinnacle Legal|Legal services|Moving to a new headquarters this year.
Beacon Insurance|Insurance|Long buying process with two rounds of security questions.
Fenwick Foods|Food production|Chilled and frozen ready meals. Runs night shifts.
Tamar Accounting|Accounting|Hard to reach from January to April.
Northgate Logistics|Logistics|Wants one supplier for all five sites.
Silverline Dental|Healthcare|Growing by buying small practices, about one a quarter.
Copperfield Brewing|Food production|
Redwood Furniture|Manufacturing|Family business. The owner likes to meet in person.
Harborview Marine|Logistics|Looks after moorings and repairs at two harbors.
Summit Outdoor|Retail|Mostly online, with four flagship stores.
Lattice Software|Technology|
Greenfield Farms|Agriculture|Very little signal on site, so anything mobile has to work offline.
Meridian Travel|Hospitality|Corporate travel bookings. New finance director since the spring.
Oakbridge Property|Real estate|Manages 60 office buildings.
"""

# Organization | name | job title | status | phone ending (blank if we don't have one)
CONTACTS = """
Halden Freight|Dana Reyes|Operations Director|Customer|01
Halden Freight|Marcus Webb|Fleet Manager|Customer|02
Halden Freight|Ines Carvalho|Finance Manager|Customer|03
Marlow Supply|Grace Okafor|Warehouse Manager|Customer|04
Marlow Supply|Peter Lindqvist|Head of Purchasing|Customer|05
Marlow Supply|Sofia Marin|IT Manager|Qualified|
Ashgrove Manufacturing|Tom Haldane|Plant Manager|Customer|06
Ashgrove Manufacturing|Yuki Tanabe|Quality Lead|Customer|07
Ashgrove Manufacturing|Rachel Stone|Chief Financial Officer|Qualified|08
Brightwater Health|Priya Nandan|Clinic Operations Lead|Customer|09
Brightwater Health|Samuel Brooks|Head of IT|Customer|10
Brightwater Health|Helen Marsh|Privacy Officer|Lead|
Juniper Retail|Leo Fontaine|Store Development Manager|Customer|11
Juniper Retail|Amara Diallo|Marketing Director|Customer|12
Juniper Retail|Chris Nolan|Regional Manager|Lead|13
Solway Energy|Fiona Galbraith|Asset Manager|Customer|14
Solway Energy|Omar Haddad|Site Engineer|Customer|15
Kestrel Education|Nora Lindgren|Learning Director|Customer|16
Kestrel Education|James Whitlock|Campus Manager|Customer|17
Kestrel Education|Bea Santos|Training Coordinator|Lead|
Orchard Biotech|Wei Zhang|Laboratory Manager|Customer|18
Orchard Biotech|Anita Kowalski|Head of Compliance|Customer|19
Orchard Biotech|Daniel Frost|Procurement Lead|Qualified|20
Calder Construction|Rob Mackenzie|Site Director|Customer|21
Calder Construction|Lucia Romano|Health and Safety Manager|Customer|22
Calder Construction|Ben Archer|Project Manager|Qualified|23
Larkfield Hotels|Camille Dubois|Group Operations Manager|Customer|24
Larkfield Hotels|Andre Silva|General Manager, Lakeside|Customer|25
Larkfield Hotels|Megan Price|Events Manager|Lead|26
Pinnacle Legal|Victor Ames|Managing Partner|Customer|27
Pinnacle Legal|Joanna Reid|Office Manager|Customer|28
Pinnacle Legal|Karim Aziz|IT Director|Qualified|
Beacon Insurance|Elena Petrova|Claims Director|Customer|29
Beacon Insurance|Martin Cho|Branch Network Manager|Customer|30
Beacon Insurance|Laura Finch|Security Analyst|Lead|31
Fenwick Foods|Gareth Hughes|Production Manager|Customer|32
Fenwick Foods|Nadia Rahman|Cold Chain Manager|Customer|33
Tamar Accounting|Owen Talbot|Partner|Customer|34
Tamar Accounting|Claire Bennett|Practice Manager|Customer|35
Northgate Logistics|Isaac Mensah|Head of Operations|Qualified|36
Northgate Logistics|Julia Weiss|Transport Planner|Lead|37
Silverline Dental|Hannah Cole|Practice Director|Qualified|38
Silverline Dental|Ravi Menon|Integration Manager|Lead|39
Copperfield Brewing|Ellie Grant|Head Brewer|Lead|40
Copperfield Brewing|Dylan Ross|Operations Manager|Qualified|
Redwood Furniture|Walter Jensen|Owner|Customer|41
Redwood Furniture|Kate Jensen|Production Planner|Customer|42
Harborview Marine|Stephen Doyle|Harbor Manager|Qualified|43
Harborview Marine|Alicia Moreno|Workshop Lead|Lead|44
Summit Outdoor|Freya Nilsen|E-commerce Director|Qualified|45
Summit Outdoor|Jack Turner|Warehouse Supervisor|Lead|
Lattice Software|Mina Park|Chief Operating Officer|Lead|46
Lattice Software|Theo Laurent|Office Lead|Lead|47
Greenfield Farms|Ruth Callahan|Farm Director|Qualified|48
Greenfield Farms|Sean Kelly|Equipment Manager|Lead|49
Meridian Travel|Paula Novak|Finance Director|Qualified|50
Meridian Travel|Aiden Clarke|Account Services Manager|Lead|51
Oakbridge Property|Simone Adler|Portfolio Director|Qualified|52
Oakbridge Property|George Tan|Facilities Manager|Customer|53
Oakbridge Property|Lily Morgan|Tenant Services Lead|Lead|54
"""

# Name | main contact (blank if not known yet) | value | days until it should close (blank if
# not known yet) | probability, where the salesperson set their own
OPEN_DEALS = {
    "New": """
Fleet tracking rollout|Marcus Webb|42000|43|
Store signage refresh|Leo Fontaine|12400|-6|15
Clinic booking system|Priya Nandan|28500|57|
Energy audit program|Fiona Galbraith|36000|78|
Staff training portal|Nora Lindgren|19800||
Tap room point of sale|Dylan Ross|9600|35|
Tenant request app|Lily Morgan|33500|82|
Booking desk phones|Aiden Clarke|14200|64|
""",
    "Qualified": """
Warehouse scanners|Grace Okafor|64000|35|
Lab stock control|Daniel Frost|47500|-9|
Site safety package|Lucia Romano|53000|50|30
Guest wifi upgrade|Camille Dubois|24600|28|
Mooring payment kiosks|Stephen Doyle|29800|61|
Practice onboarding kit|Hannah Cole|38000|46|
Returns handling system|Freya Nilsen|57500|72|20
""",
    "Proposal": """
Headquarters refit|Victor Ames|118000|41|
Claims reporting|Elena Petrova|86000|-2|
Cold chain monitoring|Nadia Rahman|72500|22|
Payroll changeover|Owen Talbot|31000|13|60
Five-site yard management|Isaac Mensah|134000|55|
Field sensor network|Ruth Callahan|45500|67|40
""",
    "Negotiation": """
Production line sensors|Tom Haldane|154000|22|80
Annual support contract|Dana Reyes|96000|8|
Branch network renewal|Martin Cho|68000|-3|
Building access upgrade|George Tan|81000|17|
Travel expense system|Paula Novak|42500|-11|65
""",
}

# Months ago | name | main contact | value
WON_DEALS = """
0|Meeting room screens|Joanna Reid|38500
0|Delivery route planner|Gareth Hughes|57000
1|Patient check-in kiosks|Samuel Brooks|84000
1|Stock count service|Peter Lindqvist|29500
1|Crew scheduling|Rob Mackenzie|46000
1|Front desk phones|Andre Silva|18500
2|Forklift maintenance|Tom Haldane|61000
2|Exam room booking|James Whitlock|22500
2|Policy archive|Elena Petrova|48000
3|Year-end close support|Claire Bennett|34000
3|Turbine inspections|Omar Haddad|59000
4|Holiday staffing tool|Amara Diallo|27000
4|Freezer sensors|Nadia Rahman|43500
4|Trailer telematics|Dana Reyes|66000
5|Sample tracking|Wei Zhang|52000
5|Visitor badges|Joanna Reid|16500
6|Quality dashboards|Yuki Tanabe|71000
6|Key card system|Camille Dubois|33000
6|Site cameras|Rob Mackenzie|25500
7|Fraud checks|Martin Cho|58000
7|Learning library|Nora Lindgren|19000
8|Nurse call upgrade|Priya Nandan|47000
8|Packing line audit|Gareth Hughes|21000
8|Dock door sensors|Grace Okafor|35500
9|Meter data service|Fiona Galbraith|54000
10|Till replacement|Leo Fontaine|39000
10|Invoice scanning|Owen Talbot|23500
11|Driver tablets|Marcus Webb|31500
11|Clean room controls|Anita Kowalski|28000
11|Workshop planning board|Walter Jensen|14500
"""

# Days ago | name | main contact | value | stage it was lost from
LOST_DEALS = """
13|Loyalty app|Amara Diallo|44000|Proposal
27|Solar monitoring|Omar Haddad|75000|Negotiation
55|Campus wifi|James Whitlock|52000|Qualified
76|Showroom lighting|Kate Jensen|12800|New
98|Tax portal|Claire Bennett|26000|Proposal
120|Crane hire system|Ben Archer|63000|Proposal
140|Spa booking|Megan Price|15500|New
165|Desk booking|Mina Park|11200|Qualified
189|Supplier portal|Sofia Marin|49000|Qualified
217|Robotics pilot|Rachel Stone|92000|Negotiation
243|Case search|Karim Aziz|37000|Qualified
261|Brewery stock system|Ellie Grant|18000|New
282|Trial reporting|Anita Kowalski|41000|New
305|Harbor cameras|Stephen Doyle|23000|Proposal
"""

# What gets written down while a deal is in each stage: type | description
DEAL_NOTES = {
    "New": """
Call|Introduced ourselves and agreed to a longer call next week
Email|Sent the overview and two customer examples
Note|Came to us through a recommendation from another customer
Call|They are comparing three suppliers and want to decide this quarter
Email|Asked for their current costs so we can show the savings
Note|The current contract ends soon, which is why they are looking
Call|Talked through what they have today and what gets in the way
Email|Shared the short video and suggested two times to talk
""",
    "Qualified": """
Call|Confirmed there is budget for this year
Note|Three people need to agree: operations, finance and IT
Email|Sent a list of questions for the site visit
Call|Walked through a demo with the whole team. Good questions on reporting
Note|They like the simple set-up. Training time is the main worry
Call|Agreed what a trial would need to prove
Email|Answered the IT questions about logins and backups
Call|Talked through the survey results
""",
    "Proposal": """
Email|Sent the proposal with two price options
Call|Went through the proposal line by line. Option two is the favorite
Note|Finance wants the cost spread over the year
Email|Sent a revised quote with the extra site added
Call|They asked for a reference from a similar company
Note|The budget holder is back on Monday
Email|Shared the delivery plan with dates for each step
""",
    "Negotiation": """
Call|Agreed the scope, waiting on final numbers
Email|Sent the draft contract for review
Note|Their lawyer wants a shorter notice period
Call|Agreed the payment terms: half up front, half on delivery
Email|Returned the contract with both changes made
Call|Confirmed the start date, as long as the contract is signed this month
""",
    "Won": """
Call|Thanked them and introduced the delivery team
Email|Sent the signed contract and the welcome pack
Note|Happy for us to use them as a reference
Call|First week went well. No open problems
""",
    "Lost": """
Call|They chose a cheaper supplier. Asked us to stay in touch
Note|The budget was moved to another project. Worth another try next year
Email|Thanked them for their time and offered to help if plans change
""",
}

CONTACT_NOTES = """
Call|Quick catch-up. Nothing needed for now
Email|Sent the invitation to the spring customer day
Note|Prefers email in the mornings
Call|Asked about adding more users later in the year
Email|Shared the new price list
Note|Met at the trade show and swapped details
Call|Left a voicemail
Email|Answered a question about the last invoice
Note|Changing roles in the summer. Ask who takes over
Call|Checked how the new set-up is going. Two small requests passed on
Email|Sent the case study they asked for
Note|Knows several people at other companies who could use our help
"""

# Deal or contact | type | description | days until it is due
FOLLOW_UPS = """
Production line sensors|Call|Send the revised quote for the sensors|-3
Branch network renewal|Email|Call back about the renewal terms|-2
Priya Nandan|Note|Share a reference from a similar clinic|-1
Annual support contract|Call|Confirm the start date for support|0
Headquarters refit|Email|Email the floor plans to the fit-out team|1
Warehouse scanners|Call|Check the scanner trial is booked|3
Owen Talbot|Note|Ask who signs off the payroll budget|5
Guest wifi upgrade|Email|Send the dates for the hotel wifi survey|6
Building access upgrade|Call|Agree who will be on site for the handover|9
Hannah Cole|Call|Arrange a visit to the newest practice|14
Five-site yard management|Note|Book the walk-round at the second site|18
"""

ACTIVITY_COUNT = 150


def _lines(text: str) -> list[list[str]]:
    return [line.split("|") for line in text.strip().splitlines()]


class _Calendar:
    """Turns "so many days ago" into believable times that are never in the future."""

    def __init__(self, random: Random):
        self.random = random
        # Chosen separately, so that the rest of the data doesn't depend on who added it.
        self.choose_person = Random(84)
        self.now = clock.now()
        self.today = clock.today()

    def ago(self, days: int) -> date:
        return self.today - timedelta(days=days)

    def moment(self, day: date) -> datetime:
        """A time in the working day, or just before now if that hasn't come yet."""
        working = time(self.random.randint(8, 16), self.random.randint(0, 59))
        midnight = datetime.combine(day, time(), clock.ZONE)
        moment = datetime.combine(day, working, clock.ZONE)
        return max(midnight, min(moment, self.now - timedelta(minutes=self.random.randint(5, 90))))

    def colleague(self) -> str:
        return self.choose_person.choice(COLLEAGUES)

    def won_day(self, months_ago: int) -> date:
        first = clock.month_start(self.today, months_ago)
        if months_ago == 0:
            return first + timedelta(days=self.random.randrange(self.today.day))
        return first + timedelta(days=self.random.randrange(28))


def fill(connection: Connection) -> None:
    random = Random(2027)
    calendar = _Calendar(random)
    organization_ids = _add_organizations(connection, calendar)
    people = _add_contacts(connection, calendar, organization_ids)
    histories = _add_deals(connection, calendar, people)
    _add_activities(connection, calendar, people, histories)


def _record(added_at: datetime, added_by: str, **values) -> dict[str, Any]:
    history = {
        "created_at": added_at,
        "created_by": added_by,
        "updated_at": added_at,
        "updated_by": added_by,
    }
    return {**history, **values}


def _insert(connection: Connection, table, rows: list[dict[str, Any]]) -> list[int]:
    """Adds them all at once, because each trip to a database on the web takes a while."""
    new = table.insert().returning(table.c.id, sort_by_parameter_order=True)
    return list(connection.scalars(new, rows))


def _add_organizations(connection, calendar) -> dict[str, int]:
    rows = [
        _record(
            calendar.moment(calendar.ago(calendar.random.randint(430, 700))),
            calendar.colleague(),
            name=name,
            website=f"https://{_web_name(name)}.example.com",
            industry=industry,
            notes=notes or None,
        )
        for name, industry, notes in _lines(ORGANIZATIONS)
    ]
    ids = _insert(connection, organizations, rows)
    return {row["name"]: new_id for row, new_id in zip(rows, ids, strict=True)}


def _web_name(organization: str) -> str:
    return organization.split()[0].lower()


def _add_contacts(connection, calendar, organization_ids) -> dict[str, dict]:
    rows = [
        _record(
            calendar.moment(calendar.ago(calendar.random.randint(400, 425))),
            calendar.colleague(),
            name=name,
            email=f"{name.lower().replace(' ', '.')}@{_web_name(organization)}.example.com",
            phone=f"(312) 555-01{phone}" if phone else None,
            job_title=job_title,
            organization_id=organization_ids[organization],
            status=status,
        )
        for organization, name, job_title, status, phone in _lines(CONTACTS)
    ]
    ids = _insert(connection, contacts, rows)
    return {
        row["name"]: {"id": new_id, "organization_id": row["organization_id"]}
        for row, new_id in zip(rows, ids, strict=True)
    }


def _add_deals(connection, calendar, people) -> dict[str, dict]:
    """Adds each deal with the stage changes that took it where it is."""
    random = calendar.random
    rows = []
    paths = []

    def add(name, person, value, path, entered, place, probability=None, close_date=None):
        """`path` is the stages it has been in, and `entered` the day it reached each one."""
        stage = path[-1]
        moments = [calendar.moment(day) for day in entered]
        # Each deal is looked after by the one person who added it.
        owner = calendar.colleague()
        row = _record(
            moments[0],
            owner,
            name=name,
            main_contact_id=people[person]["id"],
            organization_id=people[person]["organization_id"],
            stage=stage,
            lost_from_stage=path[-2] if stage == "Lost" else None,
            value=int(value),
            probability=STAGES[stage] if probability is None else probability,
            close_date=close_date,
            position=place,
        )
        # Its latest move is the last time it was changed.
        row["updated_at"] = moments[-1]
        rows.append(row)
        paths.append((path, entered, moments))

    def steps_back(last_day: date, count: int, shortest: int, longest: int) -> list[date]:
        """The days each stage was reached, working back from the last."""
        days = [last_day]
        for _ in range(count - 1):
            days.append(days[-1] - timedelta(days=random.randint(shortest, longest)))
        return days[::-1]

    for stage, listed in OPEN_DEALS.items():
        path = OPEN_STAGES[: OPEN_STAGES.index(stage) + 1]
        for place, (name, person, value, due, probability) in enumerate(_lines(listed)):
            add(
                name,
                person,
                value,
                path,
                steps_back(calendar.ago(random.randint(2, 20)), len(path), 6, 24),
                place,
                probability=int(probability) if probability else None,
                close_date=calendar.ago(-int(due)) if due else None,
            )

    won = [(calendar.won_day(int(ago)), *rest) for ago, *rest in _lines(WON_DEALS)]
    won.sort(key=lambda deal: deal[0], reverse=True)
    for place, (closed, name, person, value) in enumerate(won):
        path = (*OPEN_STAGES, "Won")
        add(name, person, value, path, steps_back(closed, 5, 5, 18), place, close_date=closed)

    for place, (ago, name, person, value, lost_from) in enumerate(_lines(LOST_DEALS)):
        path = (*OPEN_STAGES[: OPEN_STAGES.index(lost_from) + 1], "Lost")
        closed = calendar.ago(int(ago))
        days = steps_back(closed, len(path), 5, 18)
        add(name, person, value, path, days, place, close_date=closed)

    ids = _insert(connection, deals, rows)
    moves = []
    histories = {}
    for deal_id, row, (path, entered, moments) in zip(ids, rows, paths, strict=True):
        histories[row["name"]] = {"id": deal_id, "stages": list(zip(path, entered, strict=True))}
        moves += [
            _record(
                moment,
                row["created_by"],
                type=STAGE_CHANGE,
                deal_id=deal_id,
                from_stage=before,
                to_stage=after,
                happened_at=moment,
            )
            for (before, after), moment in zip(pairwise(path), moments[1:], strict=True)
        ]
    connection.execute(activities.insert(), moves)
    return histories


def _add_activities(connection, calendar, people, histories) -> None:
    random = calendar.random

    rows = []

    def log(day, kind, description, **values):
        moment = calendar.moment(day)
        # Every row sent together needs the same columns.
        blanks = {"contact_id": None, "deal_id": None, "follow_up_date": None, "done": False}
        values = {"type": kind, "description": description, "happened_at": moment, **values}
        rows.append(_record(moment, calendar.colleague(), **blanks | values))

    for about, kind, description, due in _lines(FOLLOW_UPS):
        if about in histories:
            owner = {"deal_id": histories[about]["id"]}
            first_day = histories[about]["stages"][-1][1]
        else:
            owner = {"contact_id": people[about]["id"]}
            first_day = calendar.ago(8)
        # Written down before it was due, and since the deal reached its stage.
        latest = min(calendar.ago(0), calendar.ago(-int(due)) - timedelta(days=1))
        days = max(0, min(6, (latest - first_day).days))
        day = latest - timedelta(days=random.randint(0, days))
        log(day, kind, description, follow_up_date=calendar.ago(-int(due)), **owner)

    notes = {}
    for stage, listed in DEAL_NOTES.items():
        choices = _lines(listed)
        random.shuffle(choices)
        notes[stage] = cycle(choices)

    # One note for the latest stage of every deal, then earlier stages until there are enough.
    visits = []
    for history in histories.values():
        stages = history["stages"]
        ends = [day for _, day in stages[1:]] + [calendar.today]
        for (stage, start), end in zip(stages, ends, strict=True):
            visits.append(
                (stage == stages[-1][0], random.random(), history["id"], stage, start, end)
            )
    visits.sort(key=lambda visit: (not visit[0], visit[1]))

    about_contacts = [*_lines(CONTACT_NOTES) * 2]
    for _, _, deal_id, stage, start, end in visits[
        : ACTIVITY_COUNT - len(rows) - len(about_contacts)
    ]:
        kind, description = next(notes[stage])
        soonest = 0 if stage in CLOSED_STAGES else min(1, (end - start).days)
        day = start + timedelta(days=random.randint(soonest, min(12, (end - start).days)))
        done = {}
        if stage not in CLOSED_STAGES and random.random() < 0.3:
            done = {"follow_up_date": min(day + timedelta(days=4), calendar.today), "done": True}
        log(day, kind, description, deal_id=deal_id, **done)

    chosen = random.sample(list(people.values()), len(about_contacts))
    for person, (kind, description) in zip(chosen, about_contacts, strict=True):
        log(calendar.ago(random.randint(1, 240)), kind, description, contact_id=person["id"])
    connection.execute(activities.insert(), rows)


def reset(url: str) -> None:
    """Replaces everything in one step, so the app can stay open while it happens."""
    if prepare(url, fill):
        return
    database = Database(url)
    with database.write() as connection:
        for table in reversed(metadata.sorted_tables):
            connection.execute(table.delete())
        fill(connection)
    database.engine.dispose()


def reset_local(url: str) -> None:
    if read_address(url).get_backend_name() != "sqlite":
        sys.exit("npm run seed is only for the local copy, which keeps its data in a SQLite file.")
    reset(url)
    print("Finished. Accountable now holds fresh sample data. Refresh any page that is open.")


def reset_shared(url: str) -> None:
    address = read_address(url).render_as_string(hide_password=True)
    print(
        "This wipes the whole team's shared data, and puts sample data in its place:\n"
        f"  {address}\n"
        "Everything anyone has added or changed will be lost. Accounts are left alone."
    )
    try:
        typed = input("Type wipe to go ahead, or anything else to stop: ")
    except EOFError:
        typed = ""
    if typed.strip() != "wipe":
        sys.exit("Stopped. Nothing has changed.")
    print("Wiping the shared data...", flush=True)
    reset(url)
    print("Finished. The team's shared data is now fresh sample data.")


def main() -> None:
    try:
        url = Settings.from_environment().database_url
        if "--shared" in sys.argv:
            reset_shared(url)
        else:
            reset_local(url)
    except (SettingsMissing, DatabaseProblem) as problem:
        sys.exit(str(problem))


if __name__ == "__main__":
    main()
