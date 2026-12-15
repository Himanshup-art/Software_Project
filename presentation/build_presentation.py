from pathlib import Path
import shutil
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit

R=Path(__file__).resolve().parent
OUT=R/'TripMate-Presentation.pdf'
c=canvas.Canvas(str(OUT), pagesize=(960,540))
c.setTitle('TripMate | Travel Agency Prototype Presentation')
INK=HexColor('#142F36');TEAL=HexColor('#087F82');BG=HexColor('#F5F4ED');MUTED=HexColor('#516971');WHITE=HexColor('#FFFFFF');GOLD=HexColor('#F4C26B')
p=0
def text(x,y,s,size=18,color=INK,bold=False):
 c.setFont('Helvetica-Bold' if bold else 'Helvetica',size);c.setFillColor(color);c.drawString(x,y,s)
def wrap(x,y,s,width,size=18,color=INK):
 for l in simpleSplit(s,'Helvetica',size,width):text(x,y,l,size,color);y-=size*1.4
 return y
def start(title,kicker):
 global p
 p+=1;c.setFillColor(BG);c.rect(0,0,960,540,fill=1,stroke=0)
 text(40,502,'TRIPMATE / TRAVEL AGENCY PROTOTYPE',11,TEAL,True)
 text(40,448,title,32,INK,True);text(40,416,kicker,13,MUTED)
 text(40,22,'Academic prototype | INR estimates | Simulated booking and payment',10,MUTED)
 text(892,22,f'{p:02}',11,TEAL,True)
def card(x,y,w,h,title,body):
 c.setFillColor(WHITE);c.roundRect(x,y,w,h,12,fill=1,stroke=0)
 text(x+20,y+h-35,title,20,TEAL,True)
 wrap(x+20,y+h-70,body,w-40,17)
def note(s):wrap(40,69,s,880,13,MUTED)
def end():c.showPage()

start('A personal trip, managed by an agency','01 / THE PROBLEM')
wrap(40,354,'Travellers want a trip that fits their group, preferences and budget. Agencies need a clear way to turn those choices into an itinerary and a booking request.',870,24)
card(40,126,275,120,'Too many choices','Bring destinations and packages into one workflow.')
card(342,126,275,120,'Unclear costs','Show a clear estimate before the traveller books.')
card(644,126,275,120,'Manual follow-up','Let agency staff review saved demo bookings.')
note('Project statement: TripMate is a personalized travel-planning and booking platform for a travel agency.')
end()

start('What the prototype demonstrates','02 / OBJECTIVES AND SCOPE')
card(40,125,425,255,'For the traveller','Discover destinations. Choose Solo, Couple or Group. Start from a package or build a custom trip. Select accommodation, transport and activities; review an INR estimate, group shares and a day-by-day itinerary.')
card(490,125,430,255,'For the agency','Maintain destination, package and pricing information. Review the same browser\'s saved booking records in the public admin demo view. Demonstrate confirmation and cancellation states.')
note('Primary objective: validate the agency workflow and user experience before production integrations.')
end()

start('From discovery to booking confirmation','03 / USER JOURNEY')
steps=[('1','Discover','Browse a destination or ready-made package.'),('2','Personalize','Choose travel type, people, dates and preferences.'),('3','Review','Check cost, group split and itinerary.'),('4','Book','Create a pending booking and simulate payment.')]
for i,(num,title,body) in enumerate(steps):
 x=40+i*225
 c.setFillColor(TEAL);c.circle(x+23,354,23,fill=1,stroke=0);text(x+17,347,num,20,WHITE,True)
 card(x,164,205,150,title,body)
 if i<3:text(x+205,345,'>',22,TEAL,True)
wrap(40,118,'Agency follow-up: open the admin demo, locate the saved record and demonstrate a cancellation.',875,19)
end()

start('Architecture: implemented and intended','04 / DEPLOYMENT BOUNDARY')
card(40,225,880,155,'Implemented in this prototype','Static hosting serves the web application and PDF materials. The browser runs the planning and payment simulation logic. localStorage stores records on that device; the admin demo is publicly switchable.')
card(40,105,880,100,'Intended production architecture','React client > authenticated Express API > Prisma and a shared database; external supplier and payment APIs.')
note('Production would enforce staff roles, validate prices on the server, reserve real inventory and verify payment webhooks.')
end()

start('Diagrams explain structure and behaviour','05 / UML SUMMARY')
card(40,188,280,190,'Structure','Class and object diagrams define booking data. Component, package and deployment diagrams explain responsibility and hosting.')
card(340,188,280,190,'Behaviour','Use case, activity and interaction diagrams describe the traveller-to-agency workflow and the order of messages.')
card(640,188,280,190,'Booking state','PENDING_PAYMENT becomes CONFIRMED on simulated success. Failure stays pending. CONFIRMED can become CANCELLED.')
wrap(40,129,'The companion 20-page project guide includes 15 diagram reference pages, SRS, process model and hand-copy guidance.',875,20)
end()

start('A transparent Group estimate','06 / MANALI EXAMPLE')
text(40,369,'4 people  /  5 days  /  Comfort  /  Shared transport  /  Experiences',17,TEAL,True)
rows=[('Hotel: 2 rooms x 4 nights','26,880'),('Transport: 4 travellers','12,800'),('Activities: 4 travellers','7,200'),('Food: 4 people x 5 days','12,000'),('Agency fee: 5% of INR 58,880','2,944')]
for i,(a,b) in enumerate(rows):
 y=310-i*39
 text(48,y,a,17);text(480,y,'INR '+b,17,INK,True)
c.setFillColor(TEAL);c.roundRect(656,163,264,167,12,fill=1,stroke=0)
text(679,294,'ESTIMATED TOTAL',13,WHITE,True);text(679,252,'INR 61,824',30,WHITE,True)
text(679,208,'Equal share',14,WHITE);text(679,183,'INR 15,456 / person',18,WHITE,True)
note('The split is an estimate, not a transfer of money. Rates are demo values; no live inventory is reserved.')
end()

start('Live demonstration: a 4-minute walkthrough','07 / DEMO SCRIPT')
items=[('00:00 - 01:00','Choose Manali and Group with four travellers. Set five days and personalize the plan.'),('01:00 - 02:00','Explain the estimate and per-person share. Generate and review the itinerary.'),('02:00 - 03:00','Create a pending booking. Simulate failure, then success; show the confirmation.'),('03:00 - 04:00','Open the same-browser admin demo. Find the record and show a cancellation.')]
for i,(time,body) in enumerate(items):
 y=350-i*70;text(40,y,time,16,TEAL,True);wrap(220,y,body,690,17)
note('Keep the deployed link and downloaded PDFs ready. Rehearse once and retain a local copy as backup.')
end()

start('A clear path from prototype to production','08 / LIMITATIONS AND FUTURE WORK')
card(40,147,425,234,'Current boundaries','Browser-local storage only. Public admin demo without authentication. Simulated payments and booking records. No real inventory, supplier confirmation, money movement or automated refunds.')
card(490,147,430,234,'Next implementation stages','Add customer and staff authentication. Move records and pricing to a shared database. Integrate supplier availability and verified payment callbacks. Add notifications, audit logs and server-side validation.')
wrap(40,96,'Today\'s outcome: an agency workflow prototype that connects travel preferences, transparent estimates, itineraries and booking-state management.',880,21)
end()
c.save()
D=R.parent/'prototype'/'dist'/'materials';D.mkdir(parents=True,exist_ok=True)
shutil.copy2(OUT,D/OUT.name)
shutil.copy2(R/'TripMate-Diagrams-and-Presentation-Guide.pdf',D/'TripMate-Project-Guide.pdf')
print(f'Created {p} pages: {OUT}')
