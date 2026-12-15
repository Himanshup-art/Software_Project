from pathlib import Path
from math import atan2, cos, sin, pi
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color, white
from reportlab.lib.utils import simpleSplit
import shutil

ROOT=Path(__file__).resolve().parent
OUT=ROOT/'TripMate-Diagrams-and-Presentation-Guide.pdf'
W,H=842,595
c=canvas.Canvas(str(OUT),pagesize=(W,H))
c.setTitle('TripMate | Agency Prototype, UML Diagrams and Presentation Guide')
c.setAuthor('TripMate project team')
INK=HexColor('#233747'); TEAL=HexColor('#087E83'); PALE=HexColor('#EAF4F3'); GOLD=HexColor('#E9A846')
page=0

def text(x,y,s,size=11,color=INK,font='Helvetica'):
    c.setFillColor(color);c.setFont(font,size);c.drawString(x,y,s)
def wrap(x,y,s,width=740,size=11,leading=16):
    for line in simpleSplit(s,'Helvetica',size,width):text(x,y,line,size);y-=leading
    return y
def start(title,kicker,desc):
    global page
    page+=1;c.setFillColor(HexColor('#FFFEFA'));c.rect(0,0,W,H,fill=1,stroke=0)
    text(38,560,'TRIPMATE / AGENCY SYSTEM DESIGN',9,TEAL,'Helvetica-Bold')
    text(38,523,title,25,INK,'Helvetica-Bold');text(38,497,kicker,10,TEAL,'Helvetica-Bold')
    wrap(38,475,desc,765,10,14)
    c.setStrokeColor(HexColor('#DDE4E4'));c.line(38,39,804,39)
    text(38,24,'Generated sketch-style reference - copy by hand if handwritten submission is required.',8)
    text(775,24,str(page),9)
def done(note=''):
    if note:wrap(38,77,note,766,9,12)
    c.showPage()
def box(x,y,w,h,title,lines=(),stereo=None):
    c.setFillColor(PALE);c.setStrokeColor(INK);c.setLineWidth(1.1);c.roundRect(x,y,w,h,5,fill=1)
    c.setStrokeColor(Color(.14,.22,.28,alpha=.25));c.roundRect(x+1.7,y-.9,w-1.4,h+1.7,5,fill=0)
    if stereo:text(x+10,y+h-15,'<<'+stereo+'>>',9,TEAL);ty=y+h-32
    else:ty=y+h-20
    text(x+10,ty,title,11,INK,'Helvetica-Bold')
    if ' : ' in title and page==7:
        c.setStrokeColor(INK);c.line(x+10,ty-2,x+10+c.stringWidth(title,'Helvetica-Bold',11),ty-2)
    if lines:
        c.setStrokeColor(HexColor('#B8CDCD'));c.line(x+7,ty-8,x+w-7,ty-8)
        ly=ty-25
        for l in lines:
            for z in simpleSplit(l,'Helvetica',9,w-18):text(x+10,ly,z,9);ly-=13
    return (x,y,w,h)
def arrow(x1,y1,x2,y2,label='',dashed=False):
    c.setStrokeColor(INK);c.setLineWidth(1);c.setDash(4,3) if dashed else c.setDash()
    c.line(x1,y1,x2,y2);c.setDash();a=atan2(y2-y1,x2-x1)
    for off in [-.45,.45]:c.line(x2,y2,x2-7*cos(a+off),y2-7*sin(a+off))
    if label:
        mx=(x1+x2)/2;my=(y1+y2)/2+7
        tw=c.stringWidth(label,'Helvetica',8);c.setFillColor(HexColor('#FFFEFA'));c.rect(mx-tw/2-3,my-2,tw+6,11,fill=1,stroke=0)
        text(mx-tw/2,my,label,8)
def line(x1,y1,x2,y2,label=''):
    c.setStrokeColor(INK);c.line(x1,y1,x2,y2)
    if label:text((x1+x2)/2+4,(y1+y2)/2+6,label,8)
def ellipse(x,y,w,h,s):
    c.setFillColor(PALE);c.setStrokeColor(INK);c.ellipse(x,y,x+w,y+h,fill=1)
    for i,l in enumerate(simpleSplit(s,'Helvetica',10,w-20)):text(x+(w-c.stringWidth(l,'Helvetica',10))/2,y+h/2+4-i*12,l,10)
def actor(x,y,name):
    c.setStrokeColor(INK);c.circle(x,y+33,8);c.line(x,y+25,x,y);c.line(x-14,y+17,x+14,y+17);c.line(x,y,x-13,y-18);c.line(x,y,x+13,y-18);text(x-30,y-35,name,10)
def bullet(y,title,body):
    text(44,y,title,13,TEAL,'Helvetica-Bold');return wrap(44,y-22,body,747,11,16)-25

start('TripMate','PROTOTYPE + SYSTEM ANALYSIS & DESIGN','A personalized travel-planning and booking experience for a travel agency.')
text(45,401,'Plan a trip. Explain the system. Demonstrate the flow.',23,INK,'Helvetica-Bold')
box(45,222,225,130,'Traveller experience',['Discover destinations','Solo / Couple / Group','Budget, itinerary, expense split'])
box(306,222,225,130,'Agency experience',['Manage destinations and packages','Maintain prices and bookings','Review the same browser records'])
box(567,222,225,130,'Presentation pack',['15 diagram reference pages','Scope, SRS and process model','A concise live-demo script'])
wrap(45,171,'Submission note: these are generated hand-drawn-style guides, not physically handwritten diagrams. Reproduce the shapes, labels and relationships on paper if your instructor requires handmade work.',745,12,18)
done('Prepared for an agency prototype presentation. INR is used throughout; estimates and payments are demonstrations.')

start('Scope and honest demo boundaries','01 / WHAT IS IMPLEMENTED','Keep the prototype demonstration separate from the proposed production design.')
y=418
y=bullet(y,'Prototype delivered','A browser application for discovering trips, selecting travel type and budget, customizing a plan, estimating group shares, generating an itinerary and recording a simulated booking. An openly accessible demo admin view manages records stored in the same browser.')
y=bullet(y,'Data and payment behaviour','The deployed static prototype uses browser localStorage. Records are local to that browser and can disappear if storage is cleared. Payment is simulated; no funds are moved, no supplier inventory is reserved, and no real authentication or private admin access is implemented.')
y=bullet(y,'Proposed production system','The React / Express / Prisma architecture represents a future implementation: authenticated customers and agency staff, server-side validation, a shared database, live supplier inventory and a payment provider with verified webhooks.')
done('In your presentation say: "This is an agency workflow prototype. Production integrations are represented by the design diagrams."')

start('Software requirements specification','02 / SRS SUMMARY','Actors: traveller, agency administrator; proposed external actors: payment provider and travel suppliers.')
y=420
y=bullet(y,'FR-01 to FR-03 | Discover and personalize','Browse destinations and ready-made packages; select Solo, Couple or Group; enter a budget and party size; customize accommodation, transport, food and activities.')
y=bullet(y,'FR-04 to FR-06 | Plan and book','Calculate an INR estimate, generate a day-by-day itinerary, and show an equal per-person group estimate. Create a PENDING_PAYMENT booking; successful payment simulation confirms it. Failure leaves it pending. A confirmed booking can be cancelled.')
y=bullet(y,'FR-07 | Agency operations','Maintain destination, package and pricing information; inspect bookings in the demo browser. Production authorization must restrict these operations to agency staff.')
y=bullet(y,'Quality and acceptance criteria','Responsive and readable forms; explicit validation; clear estimate breakdown; consistent booking states. Verify one Solo, one Couple and one Group flow, one failed payment, one successful payment and a confirmed-to-cancelled transition.')
done('Subtotal = hotel x ceil(people/2) rooms x nights + transport x people + food x people x days + activities x people. Total adds 5% agency fee.')

start('Process model and presentation plan','03 / ITERATIVE PROTOTYPING','An evolutionary prototype fits a travel agency whose package choices and booking workflow need early feedback.')
for x,t,l in [(40,'1. Understand',['Agency needs','Traveller scenarios']), (235,'2. Prototype',['Screens and estimate','Booking simulation']), (430,'3. Review',['Instructor / agency demo','Record observations']), (625,'4. Improve',['Refine workflow','Validate acceptance'])]:box(x,300,175,115,t,l)
for x in [215,410,605]:arrow(x,356,x+20,356)
arrow(710,300,710,255);arrow(710,255,322,255,'Feedback loop');arrow(322,255,322,300)
wrap(42,205,'Why this model: visible screens make requirements easier to validate before adding expensive supplier and payment integrations. Each iteration should have a short requirements list, updated diagrams and an observable acceptance check.',754,12,18)
wrap(42,137,'Suggested presentation: problem and agency scope (1 min), requirements and diagrams (3 min), traveller-to-admin live demo (4 min), limitations and next steps (1 min).',754,11,16)
done()

start('Use case diagram','04 / BEHAVIOURAL VIEW','The boundary encloses TripMate. The payment provider is a proposed production actor.')
c.setStrokeColor(INK);c.roundRect(173,112,484,321,7);text(187,415,'TripMate agency platform',11,TEAL,'Helvetica-Bold')
actor(80,290,'Traveller');actor(748,290,'Agency admin');actor(748,150,'Payment API')
for x,y,s in [(200,340,'Discover trips'),(200,255,'Customize trip'),(200,170,'Book trip'),(450,340,'Manage catalogue'),(450,255,'Manage bookings'),(450,170,'Process payment')]:ellipse(x,y,180,48,s)
for yy in [364,279,194]:line(95,305,200,yy)
for yy in [364,279]:line(734,305,630,yy)
line(734,165,630,194);arrow(380,194,450,194,'<<include>>',True)
done('Book trip includes payment processing. In this prototype the payment actor is replaced by a local simulation; admin has no login.')

start('Class diagram','05 / STATIC DOMAIN MODEL','Proposed domain classes. Association endpoints show multiplicities; behaviour is illustrative.')
box(40,290,180,135,'Customer',['customerId: UUID','name: String','email: String','+ createBooking()'])
box(315,290,205,135,'Booking',['bookingId: UUID','status: BookingStatus','totalINR: Decimal','+ confirm(); + cancel()'])
box(615,290,185,135,'PaymentAttempt',['attemptId: UUID','result: Success | Failure','amountINR: Decimal'])
line(220,350,315,350,'places');text(225,330,'1',9);text(282,330,'0..*',9)
line(520,350,615,350,'has');text(526,330,'1',9);text(584,330,'0..*',9)
box(40,115,180,115,'Destination',['destinationId: UUID','name: String','region: String'])
box(315,115,205,115,'TripPlan',['people: Integer','days: Integer','budgetINR: Decimal','+ estimate(); + itinerary()'])
box(615,115,185,115,'Package',['packageId: UUID','basePriceINR: Decimal','title: String'])
line(417,290,417,230);text(425,275,'1',9);text(425,238,'1 plan',9)
line(220,170,315,170,'visits');text(226,151,'1',9);text(281,151,'0..*',9)
line(520,170,615,170,'based on');text(526,151,'0..*',9);text(584,151,'0..1',9)
done('A custom trip may have no package. Payment attempts are separate from booking status; a failed attempt does not confirm a booking.')

start('Object diagram','06 / ONE GROUP BOOKING SNAPSHOT','Instance notation is instanceName : Class. Values below describe a hypothetical confirmed booking.')
box(45,291,220,135,'maya : Customer',['customerId = C101','name = Maya Sharma','email = maya@example.test'])
box(315,291,220,135,'goaBooking : Booking',['bookingId = B204','status = CONFIRMED','totalINR = 36000'])
box(585,291,210,135,'attempt1 : PaymentAttempt',['result = Success','amountINR = 36000'])
line(265,355,315,355,'places');line(535,355,585,355,'has')
box(315,127,220,115,'goaPlan : TripPlan',['people = 4; days = 3','rooms = 2; nights = 2','equal share = INR 9000'])
box(45,127,220,115,'goa : Destination',['name = Goa','region = India'])
line(425,291,425,242,'plan');line(265,181,315,181,'visits')
done('Underline object titles when drawing by hand. Snapshot values are illustrative; the live estimate depends on selected rates.')

start('Component diagram','07 / PROTOTYPE IMPLEMENTATION','Logical components of the deployed browser prototype. Dashed arrows indicate dependencies.')
box(45,295,210,125,'Traveller UI',['Discover, configure, itinerary','Booking and payment screens'],'component')
box(315,295,210,125,'Planner Logic',['Estimate calculator','Itinerary generation'],'component')
box(585,295,210,125,'Browser Storage',['localStorage data','Plans, bookings, catalogue'],'component')
box(45,127,210,100,'Admin Demo UI',['Catalogue and booking editor'],'component')
box(315,127,210,100,'Payment Simulator',['Success / failure outcome'],'component')
arrow(255,355,315,355,'uses',True);arrow(525,355,585,355,'reads / writes',True)
arrow(150,227,150,295,'shared application',True);arrow(255,178,315,178,'demo flow',True)
arrow(525,178,690,295,'updates booking',True)
done('These are logical browser components, not independently deployed services. No remote payment component is called.')

start('Composite structure diagram','08 / INTERNAL COLLABORATION','A proposed TripPlanner structured classifier contains cooperating parts and exposes a planning port.')
c.setStrokeColor(INK);c.roundRect(140,125,650,300,7);text(157,404,'TripPlanner',14,INK,'Helvetica-Bold')
box(183,282,240,90,'calculator : CostCalculator',['estimate(selections): INR'])
box(502,282,240,90,'builder : ItineraryBuilder',['build(days, activities): Plan'])
box(337,148,240,90,'store : PlanRepository',['save(plan); load(planId)'])
c.setFillColor(white);c.rect(133,318,14,14,fill=1);text(37,344,'planning port',9)
arrow(55,325,133,325,'request');line(147,325,183,325)
line(423,325,502,325,'estimate');line(303,282,400,238,'persist');line(622,282,514,238,'persist')
done('Part labels use role : Type. Port delegation routes an external request to internal parts; connectors show their collaboration.')

start('Deployment diagram','09 / ACTUAL VS PROPOSED','The current deployment is static hosting plus a browser. The production tier is a proposed extension.')
box(45,288,240,138,'User Device',['Web browser executes HTML / JS','localStorage holds demo records','Admin switch is publicly visible'],'device')
box(420,288,340,138,'Static Hosting',['Serves index.html and assets','Serves downloadable PDF guide','No application database on server'],'node')
arrow(285,356,420,356,'HTTPS asset delivery')
box(45,116,220,120,'Client Browser',['React web client'],'proposed node')
box(310,116,220,120,'Application Server',['Express API + authentication','Prisma data access'],'proposed node')
box(575,116,220,120,'Database / Providers',['Shared relational database','Payment and supplier APIs'],'proposed node')
arrow(265,174,310,174,'HTTPS');arrow(530,174,575,174,'secure calls')
done('Only the top row describes the deployed prototype. Production nodes and provider integrations are design targets.')

start('Package diagram','10 / ORGANIZING THE PROPOSED CODE','Dependencies flow from presentation through application services toward domain contracts and infrastructure.')
for x,y,t,l in [(45,290,'presentation',['Traveller screens','Agency admin screens']), (315,290,'application',['PlanTrip / BookTrip','ManageCatalogue']), (585,290,'domain',['Booking / TripPlan','Pricing rules and interfaces']), (315,121,'infrastructure',['Prisma repositories','Payment / supplier adapters'])]:
    box(x,y,210,125,t,l,'package')
arrow(255,352,315,352,'uses',True);arrow(525,352,585,352,'uses',True);arrow(420,246,420,290,'implements ports',True);arrow(525,183,690,290,'depends on contracts',True)
done('Packages group source responsibilities. They do not imply separate deployments or microservices.')

start('Profile diagram','11 / UML EXTENSIONS FOR TRIPMATE','A profile adds travel-specific annotations to UML elements; it does not change application behaviour.')
box(45,290,205,127,'Bookable',['supplierCode: String','cancellable: Boolean'],'stereotype')
box(318,290,205,127,'Class',[],'metaclass')
box(590,290,205,127,'AgencyManaged',['accessLevel: String'],'stereotype')
arrow(250,352,318,352,'extends');arrow(590,352,523,352,'extends')
for x,d in [(318,-1),(523,1)]:
    c.setFillColor(INK);p=c.beginPath();p.moveTo(x,352);p.lineTo(x+d*11,358);p.lineTo(x+d*11,346);p.close();c.drawPath(p,fill=1)
box(45,118,205,116,'Package',['supplierCode = DEMO','cancellable = true'],'Bookable')
box(318,118,205,116,'PackageAdmin',['accessLevel = STAFF'],'AgencyManaged')
box(590,118,205,116,'Constraint',['{production staff access','requires authorization}'])
arrow(147,290,147,234,'applied to',True);arrow(691,290,421,234,'applied to',True)
done('Filled triangular extension arrowheads point toward Class. Staff authorization is proposed, not active in the demo.')

start('Activity diagram with swimlanes','12 / END-TO-END WORKFLOW','Lanes separate traveller action, application processing and agency administration.')
for x,t in [(40,'Traveller'),(300,'TripMate browser'),(560,'Agency admin')]:
    c.setStrokeColor(HexColor('#BCCECE'));c.rect(x,109,240,324);text(x+14,413,t,12,TEAL,'Helvetica-Bold')
for x,y,w,h,t in [(65,335,190,44,'Select trip and travellers'),(325,335,190,44,'Calculate estimate'),(65,250,190,44,'Review itinerary / Book'),(325,250,190,44,'Save PENDING_PAYMENT'),(325,159,190,44,'Simulate payment'),(585,159,190,44,'Review confirmed booking')]:box(x,y,w,h,t)
arrow(255,357,325,357);arrow(420,335,160,294,'show plan');arrow(255,272,325,272);arrow(420,250,420,203);arrow(515,181,585,181,'success: CONFIRMED')
arrow(325,181,286,181);arrow(286,181,286,272,'failure: pending');arrow(286,272,325,272)
done('Same-browser admin can inspect saved records. If payment fails, allow another attempt; do not create a confirmed booking.')

start('State machine diagram','13 / BOOKING LIFECYCLE','States are persisted booking states, not screen names or payment-attempt results.')
c.setFillColor(INK);c.circle(64,330,7,fill=1);arrow(71,330,135,330,'create')
box(135,288,220,84,'PENDING_PAYMENT',['Awaiting simulated payment'])
box(465,288,220,84,'CONFIRMED',['Successful simulation'])
box(465,135,220,84,'CANCELLED',['Cancelled by action'])
arrow(355,330,465,330,'payment succeeds');arrow(575,288,575,219,'cancel')
arrow(245,372,245,410);arrow(245,410,103,410,'payment fails / retry');arrow(103,410,103,305);arrow(103,305,135,305)
c.setStrokeColor(INK);c.circle(754,177,10);c.setFillColor(INK);c.circle(754,177,6,fill=1);arrow(685,177,744,177)
done('A failed payment attempt keeps PENDING_PAYMENT. Cancellation here has no real refund because the prototype charges no money.')

start('Sequence diagram','14 / SUCCESSFUL BOOKING SCENARIO','Time progresses downward. Return messages are dashed; payment is local simulation.')
xs=[108,310,512,714]
for x,t in zip(xs,['Traveller','Booking UI','Payment Simulator','localStorage']):
    box(x-77,385,154,43,t);c.setStrokeColor(INK);c.setDash(4,3);c.line(x,385,x,110);c.setDash()
for a,b,y,l,d in [(0,1,350,'1. Book itinerary',False),(1,3,317,'2. Save PENDING_PAYMENT',False),(0,1,279,'3. Choose success',False),(1,2,245,'4. Simulate payment',False),(2,1,210,'5. Success result',True),(1,3,176,'6. Update CONFIRMED',False),(1,0,139,'7. Show confirmation',True)]:arrow(xs[a],y,xs[b],y,l,d)
done('Failure alternative: step 5 returns failure; skip step 6 and keep the pending booking. Admin reads the same browser storage.')

start('Communication diagram','15 / NUMBERED MESSAGE COLLABORATION','The same booking scenario emphasizes linked participants instead of a vertical time axis.')
box(55,303,220,110,'traveller : Customer',['Initiates a booking'])
box(525,303,250,110,'ui : BookingUI',['Coordinates local operations'])
box(55,121,220,110,'pay : PaymentSimulator',['Returns success or failure'])
box(525,121,250,110,'store : BrowserStorage',['Holds booking state'])
arrow(275,365,525,365,'1: book(plan)');arrow(525,329,275,329,'6: showConfirmation()')
arrow(705,303,705,231,'2: save(PENDING_PAYMENT)')
arrow(575,303,575,231,'5: update(CONFIRMED)')
arrow(525,303,275,231,'3: simulate(success)');arrow(275,205,550,303,'4: success result')
done('Message numbers define order. The UI receives the simulator result and writes the state; the simulator does not charge a card.')

start('Interaction overview diagram','16 / COORDINATING SUB-INTERACTIONS','Interaction frames summarize detailed behaviours. A decision routes the payment result.')
for x,y,t in [(55,324,'ref: Discover and customize'),(320,324,'ref: Generate itinerary'),(585,324,'ref: Create pending booking'),(585,175,'ref: Simulate payment'),(320,175,'ref: Show confirmation'),(55,175,'ref: Agency reviews booking')]:box(x,y,205,62,t)
arrow(260,355,320,355);arrow(525,355,585,355);arrow(687,324,687,237)
c.setStrokeColor(INK);c.setFillColor(PALE);p=c.beginPath();p.moveTo(551,187);p.lineTo(567,206);p.lineTo(551,225);p.lineTo(535,206);p.close();c.drawPath(p,fill=1)
arrow(585,206,567,206);arrow(535,206,525,206,'success');arrow(320,206,260,206)
arrow(551,225,551,277,'failure');arrow(551,277,687,277,'retry');arrow(687,277,687,237)
done('Each ref frame can be expanded into a sequence or activity diagram. The failure path retains the pending booking.')

start('Timing diagram','17 / BOOKING STATE OVER TIME','Illustrative relative times in seconds; these are scenario labels, not measured performance guarantees.')
left,right=220,790
for y,s in [(370,'PENDING_PAYMENT'),(275,'CONFIRMED'),(180,'CANCELLED')]:
    text(43,y-4,s,11,INK,'Helvetica-Bold');c.setStrokeColor(HexColor('#D5DEDE'));c.line(left,y,right,y)
for x,t in [(220,'t0 = 0s'),(360,'t1 = 2s'),(500,'t2 = 4s'),(650,'t3 = 8s'),(790,'t4 = 10s')]:
    c.setStrokeColor(HexColor('#E0E5E5'));c.line(x,149,x,408);text(x-19,126,t,9)
c.setStrokeColor(TEAL);c.setLineWidth(3);p=c.beginPath();p.moveTo(220,370);p.lineTo(500,370);p.lineTo(500,275);p.lineTo(650,275);p.lineTo(650,180);p.lineTo(790,180);c.drawPath(p);c.setLineWidth(1)
text(226,397,'Create booking',9);text(321,343,'Failure: unchanged',9);text(503,300,'Success',10);text(660,210,'Cancel',10)
arrow(220,106,790,106,'Time (seconds)')
done('The failed attempt at t1 does not change state. The success event at t2 and cancellation at t3 cause state transitions.')

start('High-level architecture comparison','18 / LAYERED FIRST, MICROSERVICES LATER','Recommended production starting point: a layered application. The current browser demo is smaller than either production option.')
text(50,423,'A. Layered application',16,TEAL,'Helvetica-Bold');text(455,423,'B. Microservices',16,TEAL,'Helvetica-Bold')
for y,t in [(340,'Presentation: React client'),(250,'Application: Express services'),(160,'Data: Prisma + relational DB')]:box(50,y,325,58,t)
arrow(212,340,212,308);arrow(212,250,212,218)
box(455,340,330,58,'API Gateway / authenticated clients')
for x,t in [(455,'Catalogue'),(570,'Booking'),(685,'Payments')]:box(x,237,100,62,t);arrow(x+50,340,x+50,299);box(x,157,100,45,'Own data');arrow(x+50,237,x+50,202)
done('Layered: simpler deployment and transactions for a small agency. Microservices: independent scaling, but more operational and consistency complexity.')

start('Presentation script and manual checks','19 / AGENCY DEMO CHECKLIST','Use a fictional traveller and synthetic details. Present the diagrams as a model of the demonstrated workflow.')
y=418
y=bullet(y,'1. Explain the agency problem','"TripMate helps our agency turn destination preferences and a budget into a clear package or custom itinerary, then track booking requests." Show a destination and ready-made package.')
y=bullet(y,'2. Build a Group plan','Choose Group, four people and an INR budget. Change accommodation, transport and activities; explain rooms = ceil(people/2). Compare the total and equal share, then generate the itinerary.')
y=bullet(y,'3. Demonstrate booking states','Create a pending booking, simulate failure and explain why it stays pending. Then simulate success and show confirmation. Open the same-browser admin demo and locate the record; demonstrate cancellation.')
y=bullet(y,'4. Close with implementation limits','"The prototype is a static application with browser storage and simulated payments. Production would add staff login, a shared database, supplier inventory and verified payment processing."')
done('Before presenting: test the deployed link, download this PDF, rehearse once, and keep a local copy available as a presentation backup.')
c.save()
dest=ROOT.parent/'prototype'/'dist'/'materials';dest.mkdir(parents=True,exist_ok=True)
shutil.copy2(OUT,dest/OUT.name)
print(f'Created {OUT} ({page} pages); copied to {dest}')
