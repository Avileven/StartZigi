// StartZig Lab: the ready content of each domain (30.12).
// The build AI picks one domain (or "none"). When it picks one, it does not write the FAQ and the price plans:
// they come from here, together with the chat in Messages ({item} = a record title of the demo).
// Server only: /api/lab-bank sends one domain at a time. Edit the text here to change it in every demo of that domain.
export const BANK = {
 "dining": {
  "label": "Food experiences and dining",
  "faq": [
   {
    "q": "What if I have an allergy?",
    "a": "Write it when you book. The host sees it and replies before the dinner."
   },
   {
    "q": "Can I cancel my seat?",
    "a": "Yes, for free up to 48 hours before the dinner."
   },
   {
    "q": "Can I bring my own wine?",
    "a": "Most hosts say yes. It is written on each dinner page."
   },
   {
    "q": "How do I become a host?",
    "a": "Open the Host side, add your first dinner and set the date and price."
   },
   {
    "q": "When do hosts get paid?",
    "a": "The day after the dinner, straight to your bank account."
   }
  ],
  "pricing": [
   {
    "name": "Guest",
    "price": 0,
    "blurb": "Book any dinner",
    "features": [
     "Browse all dinners",
     "Book and pay by card",
     "Message the host"
    ],
    "cta": "Find a dinner",
    "highlight": false
   },
   {
    "name": "Host",
    "price": 0,
    "blurb": "10% per seat sold",
    "features": [
     "Unlimited dinners",
     "Guest list and allergies",
     "Payout the next day"
    ],
    "cta": "Start hosting",
    "highlight": true
   },
   {
    "name": "Host Pro",
    "price": 19,
    "blurb": "For hosts who run a series",
    "features": [
     "Lower 6% fee",
     "Repeat dinners",
     "Featured on the home page"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! Is \"{item}\" OK for someone who eats no meat?",
   "Yes, I can make a vegetarian version. Just note it when you book.",
   "Great, booking two seats now.",
   "Lovely, see you there!"
  ]
 },
 "recipes": {
  "label": "Recipes and meal planning",
  "faq": [
   {
    "q": "How is the shopping list made?",
    "a": "Add recipes to your week and every ingredient is added to one list, grouped by aisle."
   },
   {
    "q": "Can I change the number of people?",
    "a": "Yes, change \"Serves\" and all the amounts change with it."
   },
   {
    "q": "Can I add my own recipes?",
    "a": "Yes, type them in or paste them from any site."
   },
   {
    "q": "Does it work for special diets?",
    "a": "Filter by vegetarian, vegan or gluten free, and the plan only uses those recipes."
   },
   {
    "q": "Can my partner see the plan?",
    "a": "Share your week with family and everyone sees the same list."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Plan this week",
    "features": [
     "Up to 30 recipes",
     "Weekly plan",
     "Shopping list"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Family",
    "price": 5,
    "blurb": "For the whole home",
    "features": [
     "Unlimited recipes",
     "Share with 6 people",
     "Nutrition per meal"
    ],
    "cta": "Try Family",
    "highlight": true
   },
   {
    "name": "Coach",
    "price": 15,
    "blurb": "For nutritionists",
    "features": [
     "Plans for clients",
     "Your own branding",
     "Client notes"
    ],
    "cta": "Go Coach",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! Can I make \"{item}\" a day ahead?",
   "Yes, it keeps well in the fridge for two days.",
   "Perfect, adding it to my plan for Tuesday.",
   "Enjoy! Tell me how it came out."
  ]
 },
 "fitness": {
  "label": "Fitness and training",
  "faq": [
   {
    "q": "I have never trained. Where do I start?",
    "a": "Start the Beginner plan. Week one is three short workouts."
   },
   {
    "q": "Do I need a gym?",
    "a": "No. Every workout has a home version with no equipment."
   },
   {
    "q": "Can I talk to a coach?",
    "a": "Yes, write to your coach in Messages and get an answer within a day."
   },
   {
    "q": "What if I miss a day?",
    "a": "Just do the next workout. The plan moves with you."
   },
   {
    "q": "Can I see my progress?",
    "a": "Your streak, minutes and personal bests are on your dashboard."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Start moving",
    "features": [
     "Beginner plan",
     "Workout log",
     "Streaks"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Plus",
    "price": 12,
    "blurb": "All plans and challenges",
    "features": [
     "All programs",
     "Monthly challenges",
     "Progress charts"
    ],
    "cta": "Get Plus",
    "highlight": true
   },
   {
    "name": "Coached",
    "price": 49,
    "blurb": "A real coach",
    "features": [
     "Personal plan",
     "Weekly check-in",
     "Chat with your coach"
    ],
    "cta": "Get a coach",
    "highlight": false
   }
  ],
  "thread": [
   "Hi coach, I felt my knees after \"{item}\". Should I stop?",
   "Go lighter this week and keep the moves slow. It should settle in a few days.",
   "OK, I will take it easy on Thursday.",
   "Good. Tell me how it feels after."
  ]
 },
 "wellbeing": {
  "label": "Mental health, sleep and habits",
  "faq": [
   {
    "q": "Is this a replacement for therapy?",
    "a": "No. It supports daily habits. If you are in crisis, contact a professional or an emergency line."
   },
   {
    "q": "How long is a session?",
    "a": "Most are 5 to 10 minutes, so they fit into a busy day."
   },
   {
    "q": "Who can see my journal?",
    "a": "Only you. Entries are private unless you choose to share one."
   },
   {
    "q": "Do I need to do it every day?",
    "a": "Daily is best, but any day you show up counts."
   },
   {
    "q": "Can I see patterns in my mood?",
    "a": "Yes, your dashboard shows mood and sleep over the weeks."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Daily basics",
    "features": [
     "Mood journal",
     "5 guided sessions",
     "Sleep log"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Premium",
    "price": 9,
    "blurb": "The full library",
    "features": [
     "All programs",
     "Sleep stories",
     "Mood insights"
    ],
    "cta": "Go Premium",
    "highlight": true
   },
   {
    "name": "With a guide",
    "price": 39,
    "blurb": "A person by your side",
    "features": [
     "Weekly chat with a guide",
     "Personal plan",
     "Monthly review"
    ],
    "cta": "Find a guide",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, \"{item}\" helped, but I still wake up at 4 am.",
   "That is common under stress. Try the wind-down routine tonight and no screens after 10.",
   "I will try it tonight.",
   "Write me tomorrow how the night went."
  ]
 },
 "health_care": {
  "label": "Doctors, therapists and clinics",
  "faq": [
   {
    "q": "Is this for emergencies?",
    "a": "No. In an emergency call your local emergency number."
   },
   {
    "q": "How do online visits work?",
    "a": "You get a video link in your booking. Join from your phone or computer."
   },
   {
    "q": "Can I cancel?",
    "a": "Yes, for free up to 24 hours before the visit."
   },
   {
    "q": "Do you work with my insurance?",
    "a": "Each practitioner lists the insurers they accept on their page."
   },
   {
    "q": "Is my medical information private?",
    "a": "Only you and the practitioner you book can see it."
   }
  ],
  "pricing": [
   {
    "name": "Patient",
    "price": 0,
    "blurb": "Book care",
    "features": [
     "Search by specialty",
     "Book and pay online",
     "Visit reminders"
    ],
    "cta": "Find care",
    "highlight": false
   },
   {
    "name": "Practitioner",
    "price": 39,
    "blurb": "Fill your calendar",
    "features": [
     "Online booking page",
     "Reminders that cut no-shows",
     "Video visits"
    ],
    "cta": "Join as practitioner",
    "highlight": true
   },
   {
    "name": "Clinic",
    "price": 149,
    "blurb": "For teams",
    "features": [
     "Up to 10 practitioners",
     "Shared calendar",
     "Reports"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Hello, do you have anything this week? It is about \"{item}\".",
   "Yes, Thursday at 10:30 is open. Bring any test results you have.",
   "Thursday works. Booking it now.",
   "Great, see you Thursday."
  ]
 },
 "pets": {
  "label": "Pets and pet care",
  "faq": [
   {
    "q": "Are sitters checked?",
    "a": "Every sitter has an ID check and reviews from other owners."
   },
   {
    "q": "What if my pet gets sick?",
    "a": "The sitter calls you and takes your pet to the nearest vet."
   },
   {
    "q": "Can I meet the sitter first?",
    "a": "Yes, ask for a free 15-minute meeting in Messages."
   },
   {
    "q": "How do I pay?",
    "a": "By card when you book. The sitter is paid after the service."
   },
   {
    "q": "Can I get updates?",
    "a": "Most sitters send photos and a short note after each visit."
   }
  ],
  "pricing": [
   {
    "name": "Owner",
    "price": 0,
    "blurb": "Find care",
    "features": [
     "Search sitters near you",
     "Book and pay",
     "Photo updates"
    ],
    "cta": "Find a sitter",
    "highlight": false
   },
   {
    "name": "Sitter",
    "price": 0,
    "blurb": "12% per booking",
    "features": [
     "Your own page",
     "Calendar",
     "Paid after each job"
    ],
    "cta": "Become a sitter",
    "highlight": true
   },
   {
    "name": "Sitter Pro",
    "price": 15,
    "blurb": "Grow your clients",
    "features": [
     "Lower 7% fee",
     "Top of search",
     "Repeat bookings"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! About \"{item}\": my dog pulls a lot on the lead. Is that OK?",
   "Sure, I use a harness for dogs who pull. Mornings at 8 work?",
   "Perfect, starting Monday.",
   "Great! I will send a photo after the first time."
  ]
 },
 "travel": {
  "label": "Travel, trips and tours",
  "faq": [
   {
    "q": "What if it rains?",
    "a": "The guide decides by the morning. If the tour is off you get a full refund."
   },
   {
    "q": "Can I book a private tour?",
    "a": "Many guides offer private dates. Ask in Messages."
   },
   {
    "q": "How many people are in a group?",
    "a": "Up to 12, so everyone can hear the guide."
   },
   {
    "q": "Can I cancel?",
    "a": "Free cancellation up to 24 hours before the start."
   },
   {
    "q": "How do I become a guide?",
    "a": "Open the Guide side, add your first tour and choose dates."
   }
  ],
  "pricing": [
   {
    "name": "Traveler",
    "price": 0,
    "blurb": "Book tours",
    "features": [
     "Tours in 40 cities",
     "Free cancellation",
     "Message guides"
    ],
    "cta": "Find a tour",
    "highlight": false
   },
   {
    "name": "Guide",
    "price": 0,
    "blurb": "15% per seat",
    "features": [
     "Your tour page",
     "Group calendar",
     "Weekly payouts"
    ],
    "cta": "Become a guide",
    "highlight": true
   },
   {
    "name": "Guide Pro",
    "price": 25,
    "blurb": "For full-time guides",
    "features": [
     "Lower 9% fee",
     "Private tour requests",
     "Featured listing"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! Is \"{item}\" OK for a 10-year-old?",
   "Yes, kids love it. Good shoes please, there are some stairs.",
   "Great, booking for two adults and one child.",
   "See you at the meeting point!"
  ]
 },
 "gear_rental": {
  "label": "Renting and sharing things",
  "faq": [
   {
    "q": "What if something breaks?",
    "a": "Every rental has a deposit, and our cover pays for damage up to $1,000."
   },
   {
    "q": "How do I pick it up?",
    "a": "You agree on a time with the owner in Messages."
   },
   {
    "q": "When does the owner get paid?",
    "a": "The day after the item comes back."
   },
   {
    "q": "Can I rent for a week?",
    "a": "Yes. Many owners give a lower price for 7 days or more."
   },
   {
    "q": "What can I list?",
    "a": "Anything legal you can lend safely: gear, tools, cameras, toys."
   }
  ],
  "pricing": [
   {
    "name": "Renter",
    "price": 0,
    "blurb": "Rent anything",
    "features": [
     "Search near you",
     "Pay by card",
     "Damage cover"
    ],
    "cta": "Find gear",
    "highlight": false
   },
   {
    "name": "Owner",
    "price": 0,
    "blurb": "15% per rental",
    "features": [
     "List unlimited items",
     "Calendar",
     "Paid after return"
    ],
    "cta": "List an item",
    "highlight": true
   },
   {
    "name": "Rental shop",
    "price": 29,
    "blurb": "For businesses",
    "features": [
     "Lower 8% fee",
     "Bulk listings",
     "Shop page"
    ],
    "cta": "Open a shop",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! Is \"{item}\" free from Thursday to Saturday?",
   "Yes, it is. You can pick it up Thursday after 6.",
   "Great, booking it now.",
   "Thanks! I will send you the address in the morning."
  ]
 },
 "home_services": {
  "label": "Home services and repairs",
  "faq": [
   {
    "q": "Are the pros licensed?",
    "a": "Plumbers and electricians show their license on their page. Every pro has an ID check."
   },
   {
    "q": "How do I know the price?",
    "a": "Each pro shows a starting price and agrees the final price before starting."
   },
   {
    "q": "What if I am not happy?",
    "a": "Tell us within 7 days and we send the pro back or refund you."
   },
   {
    "q": "Can I book for today?",
    "a": "Yes, filter by \"Today\" to see who is free now."
   },
   {
    "q": "How do I pay?",
    "a": "By card in the app after the job is done."
   }
  ],
  "pricing": [
   {
    "name": "Customer",
    "price": 0,
    "blurb": "Book a pro",
    "features": [
     "Compare pros",
     "Pay after the job",
     "7-day promise"
    ],
    "cta": "Book a pro",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 0,
    "blurb": "10% per job",
    "features": [
     "Your profile",
     "Job requests near you",
     "Fast payment"
    ],
    "cta": "Join as a pro",
    "highlight": true
   },
   {
    "name": "Pro Plus",
    "price": 29,
    "blurb": "More jobs",
    "features": [
     "Lower 5% fee",
     "Top of search",
     "Repeat customers"
    ],
    "cta": "Get Pro Plus",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, can you come today for \"{item}\"?",
   "Yes, I can be there at 4. I will confirm the price before I start.",
   "Great, see you at 4.",
   "On my way at 3:40, I will message when I park."
  ]
 },
 "real_estate": {
  "label": "Homes, rentals and property",
  "faq": [
   {
    "q": "Are the listings real?",
    "a": "Every landlord confirms their phone and ID, and we remove reported listings within a day."
   },
   {
    "q": "Is there a broker fee?",
    "a": "No. You deal straight with the landlord."
   },
   {
    "q": "How do I book a viewing?",
    "a": "Ask in Messages and pick a time the landlord offers."
   },
   {
    "q": "Can I save searches?",
    "a": "Yes, and get a message when a new home matches."
   },
   {
    "q": "How do I list my home?",
    "a": "Open the Landlord side, add photos, rent and the date it is free."
   }
  ],
  "pricing": [
   {
    "name": "Renter",
    "price": 0,
    "blurb": "Find a home",
    "features": [
     "All listings",
     "Saved searches",
     "Message landlords"
    ],
    "cta": "Start searching",
    "highlight": false
   },
   {
    "name": "Landlord",
    "price": 19,
    "blurb": "Per listing",
    "features": [
     "Listing for 60 days",
     "Viewing calendar",
     "Renter profiles"
    ],
    "cta": "List a home",
    "highlight": true
   },
   {
    "name": "Agency",
    "price": 99,
    "blurb": "Per month",
    "features": [
     "Unlimited listings",
     "Team access",
     "Lead reports"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, is \"{item}\" still available? Can I see it this week?",
   "Yes! Wednesday at 6 or Thursday at 7?",
   "Wednesday at 6 is great.",
   "See you then."
  ]
 },
 "tutoring": {
  "label": "Tutors and private lessons",
  "faq": [
   {
    "q": "Is there a trial lesson?",
    "a": "Most tutors offer the first 30 minutes free. It says so on their page."
   },
   {
    "q": "How do online lessons work?",
    "a": "You get a video link with a shared whiteboard in your booking."
   },
   {
    "q": "Can I cancel a lesson?",
    "a": "Free up to 12 hours before. Later cancellations are charged half."
   },
   {
    "q": "Can I buy a package?",
    "a": "Many tutors sell packs of 5 or 10 lessons at a lower price."
   },
   {
    "q": "How do I become a tutor?",
    "a": "Open the Tutor side, add your subjects and your free hours."
   }
  ],
  "pricing": [
   {
    "name": "Student",
    "price": 0,
    "blurb": "Book lessons",
    "features": [
     "All tutors",
     "Free trial lessons",
     "Lesson reminders"
    ],
    "cta": "Find a tutor",
    "highlight": false
   },
   {
    "name": "Tutor",
    "price": 0,
    "blurb": "12% per lesson",
    "features": [
     "Your tutor page",
     "Calendar and video",
     "Weekly payouts"
    ],
    "cta": "Start teaching",
    "highlight": true
   },
   {
    "name": "Tutor Pro",
    "price": 19,
    "blurb": "Full-time tutors",
    "features": [
     "Lower 6% fee",
     "Packages",
     "Featured in search"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, can we start \"{item}\" this week? The exam is in March.",
   "Yes, Sunday at 5 for a first lesson?",
   "Sunday at 5 is perfect.",
   "Great, bring your last test."
  ]
 },
 "courses": {
  "label": "Online courses and learning",
  "faq": [
   {
    "q": "How long do I have access?",
    "a": "For life, including future updates of the course."
   },
   {
    "q": "Do I get a certificate?",
    "a": "Yes, when you finish all lessons and the final quiz."
   },
   {
    "q": "Can I ask the teacher questions?",
    "a": "Yes, under every lesson and in Messages."
   },
   {
    "q": "Is there a refund?",
    "a": "Full refund within 14 days if you watched less than a third."
   },
   {
    "q": "Can I learn on my phone?",
    "a": "Yes, every lesson works on phone, tablet and computer."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Try it",
    "features": [
     "First lesson of every course",
     "Quizzes",
     "Progress tracking"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "All access",
    "price": 19,
    "blurb": "Every course",
    "features": [
     "All courses",
     "Certificates",
     "Ask the teachers"
    ],
    "cta": "Get all access",
    "highlight": true
   },
   {
    "name": "Teams",
    "price": 12,
    "blurb": "Per person, 5 or more",
    "features": [
     "Team dashboard",
     "Assign courses",
     "Reports"
    ],
    "cta": "For teams",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, I am stuck in \"{item}\". Is there another example?",
   "Yes! There is an extra example under the lesson.",
   "Got it now, thanks!",
   "Great. The quiz at the end will lock it in."
  ]
 },
 "books": {
  "label": "Books and reading",
  "faq": [
   {
    "q": "How does the book club work?",
    "a": "Each month the club picks a book, and you meet online on the date in the calendar."
   },
   {
    "q": "Can I track my reading?",
    "a": "Yes, mark books as reading or finished and set a yearly goal."
   },
   {
    "q": "Can I start my own club?",
    "a": "Yes, create a club and invite friends with a link."
   },
   {
    "q": "Are reviews public?",
    "a": "You choose for each review: public, club only or private."
   },
   {
    "q": "Do you sell books?",
    "a": "No, we link to where you can buy or borrow them."
   }
  ],
  "pricing": [
   {
    "name": "Reader",
    "price": 0,
    "blurb": "Read and share",
    "features": [
     "Reading list",
     "Join clubs",
     "Yearly goal"
    ],
    "cta": "Join free",
    "highlight": false
   },
   {
    "name": "Club host",
    "price": 5,
    "blurb": "Run your club",
    "features": [
     "Private clubs",
     "Meeting calendar",
     "Polls for next book"
    ],
    "cta": "Start a club",
    "highlight": true
   },
   {
    "name": "Library",
    "price": 49,
    "blurb": "For libraries and schools",
    "features": [
     "Many clubs",
     "Member reports",
     "Your branding"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Are you reading \"{item}\" for this month's club?",
   "Yes, halfway through. No spoilers please!",
   "Ha, deal. See you at the meeting.",
   "See you there!"
  ]
 },
 "events": {
  "label": "Events, meetups and tickets",
  "faq": [
   {
    "q": "Where is my ticket?",
    "a": "In My tickets, with a QR code to show at the door."
   },
   {
    "q": "Can I get a refund?",
    "a": "Up to 7 days before the event, unless the organizer says otherwise."
   },
   {
    "q": "Can I give my ticket to a friend?",
    "a": "Yes, send it from My tickets with their email."
   },
   {
    "q": "How do I create an event?",
    "a": "Open the Organizer side, add the date, place and ticket price."
   },
   {
    "q": "What does it cost organizers?",
    "a": "Free events are free. Paid events pay 5% per ticket."
   }
  ],
  "pricing": [
   {
    "name": "Attendee",
    "price": 0,
    "blurb": "Find events",
    "features": [
     "All events",
     "Tickets on your phone",
     "Reminders"
    ],
    "cta": "Find events",
    "highlight": false
   },
   {
    "name": "Organizer",
    "price": 0,
    "blurb": "5% per paid ticket",
    "features": [
     "Event page",
     "Ticket sales",
     "Check-in app"
    ],
    "cta": "Create an event",
    "highlight": true
   },
   {
    "name": "Pro organizer",
    "price": 39,
    "blurb": "Many events",
    "features": [
     "Lower 2% fee",
     "Your branding",
     "Attendee reports"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! Is there parking near \"{item}\"?",
   "Yes, the lot across the street is free in the evening.",
   "Perfect, buying two tickets.",
   "Enjoy!"
  ]
 },
 "social": {
  "label": "Meeting people, dating and friends",
  "faq": [
   {
    "q": "Is it safe?",
    "a": "Every member confirms their phone, and hangouts happen in public places."
   },
   {
    "q": "Do I have to go alone?",
    "a": "You can bring a friend if the hangout has two free spots."
   },
   {
    "q": "Can I host a hangout?",
    "a": "Yes, anyone can. Choose a public place and the number of spots."
   },
   {
    "q": "What if someone makes me uncomfortable?",
    "a": "Report them from their profile. We review every report within a day."
   },
   {
    "q": "Is it free?",
    "a": "Joining hangouts is free. Some hosts ask to split costs like a court fee."
   }
  ],
  "pricing": [
   {
    "name": "Member",
    "price": 0,
    "blurb": "Join hangouts",
    "features": [
     "All hangouts",
     "Host your own",
     "Messages"
    ],
    "cta": "Join free",
    "highlight": false
   },
   {
    "name": "Plus",
    "price": 6,
    "blurb": "More people",
    "features": [
     "See who is going",
     "Hangout alerts",
     "Unlimited hosting"
    ],
    "cta": "Get Plus",
    "highlight": true
   },
   {
    "name": "Organizer",
    "price": 19,
    "blurb": "Run a group",
    "features": [
     "Group page",
     "Recurring hangouts",
     "Member list"
    ],
    "cta": "Start a group",
    "highlight": false
   }
  ],
  "thread": [
   "Hey! First time at \"{item}\". Do I need to know anyone?",
   "Not at all, most people come alone. Just come!",
   "Great, see you there.",
   "See you! Look for the big table."
  ]
 },
 "family": {
  "label": "Parents, kids and family",
  "faq": [
   {
    "q": "Can both parents use it?",
    "a": "Yes, invite your partner and everyone sees the same plan."
   },
   {
    "q": "Can kids have their own view?",
    "a": "Yes, kids see only their tasks and points."
   },
   {
    "q": "Does it work with my calendar?",
    "a": "You can connect Google or Apple calendar."
   },
   {
    "q": "Can I add babysitters?",
    "a": "Add them as guests who see only the days they work."
   },
   {
    "q": "Is it free?",
    "a": "The basic plan is free for one family."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "One family",
    "features": [
     "Shared tasks",
     "Two adults",
     "Reminders"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Family",
    "price": 4,
    "blurb": "The whole crew",
    "features": [
     "Kids views",
     "Points and rewards",
     "Calendar sync"
    ],
    "cta": "Try Family",
    "highlight": true
   },
   {
    "name": "Family Plus",
    "price": 8,
    "blurb": "Big families",
    "features": [
     "Grandparents and sitters",
     "School forms",
     "Shared lists"
    ],
    "cta": "Get Plus",
    "highlight": false
   }
  ],
  "thread": [
   "Can you take care of \"{item}\" tomorrow? I have a late meeting.",
   "Yes, I will leave work early.",
   "Thank you! I will do Thursday then.",
   "Deal."
  ]
 },
 "sports": {
  "label": "Sports clubs, teams and leagues",
  "faq": [
   {
    "q": "Can parents see the schedule?",
    "a": "Yes, parents join with a link and see every match and practice."
   },
   {
    "q": "How do players say they cannot come?",
    "a": "Tap \"Can't make it\" on the match. The coach sees it right away."
   },
   {
    "q": "Can we collect fees?",
    "a": "Yes, send a payment request to every family."
   },
   {
    "q": "Does it work for a whole league?",
    "a": "Yes, the League plan has all teams and the table."
   },
   {
    "q": "Is there an app?",
    "a": "It works on any phone browser and can be added to the home screen."
   }
  ],
  "pricing": [
   {
    "name": "Team",
    "price": 0,
    "blurb": "One team",
    "features": [
     "Schedule",
     "Attendance",
     "Team chat"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Club",
    "price": 29,
    "blurb": "Many teams",
    "features": [
     "Up to 20 teams",
     "Fees and payments",
     "Club news"
    ],
    "cta": "Try Club",
    "highlight": true
   },
   {
    "name": "League",
    "price": 99,
    "blurb": "A whole league",
    "features": [
     "League table",
     "Referee schedule",
     "Results page"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Coach, I cannot make \"{item}\". I am sick.",
   "Thanks for telling me. Get well!",
   "Will I still be in the squad next week?",
   "Of course, see you at practice."
  ]
 },
 "beauty": {
  "label": "Beauty, salons and local bookings",
  "faq": [
   {
    "q": "Can I book online any time?",
    "a": "Yes, see free times and book in seconds, day or night."
   },
   {
    "q": "How do I cancel?",
    "a": "From your booking, free up to 24 hours before."
   },
   {
    "q": "Will I get a reminder?",
    "a": "Yes, a message the day before and two hours before."
   },
   {
    "q": "Can I choose the stylist?",
    "a": "Yes, pick a person or \"anyone free\"."
   },
   {
    "q": "Do I pay in the app?",
    "a": "You can pay in the app or at the salon."
   }
  ],
  "pricing": [
   {
    "name": "Client",
    "price": 0,
    "blurb": "Book anywhere",
    "features": [
     "Online booking",
     "Reminders",
     "Rebook in one tap"
    ],
    "cta": "Book now",
    "highlight": false
   },
   {
    "name": "Salon",
    "price": 29,
    "blurb": "Your booking page",
    "features": [
     "Online calendar",
     "Reminders that cut no-shows",
     "Client notes"
    ],
    "cta": "Start free trial",
    "highlight": true
   },
   {
    "name": "Salon Plus",
    "price": 59,
    "blurb": "Bigger teams",
    "features": [
     "Up to 10 staff",
     "Deposits",
     "Reports"
    ],
    "cta": "Get Plus",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, do you have anything Friday morning for \"{item}\"?",
   "Yes, 10:00 or 11:30.",
   "10:00 please.",
   "Booked! See you Friday."
  ]
 },
 "personal_finance": {
  "label": "Budgets and personal money",
  "faq": [
   {
    "q": "Do I have to connect my bank?",
    "a": "No. You can type expenses or import a file from your bank."
   },
   {
    "q": "Is my data safe?",
    "a": "Your data is encrypted and never sold."
   },
   {
    "q": "Can I set a monthly budget?",
    "a": "Yes, per category, and see what is left each day."
   },
   {
    "q": "Can my partner join?",
    "a": "Yes, share a budget and both add expenses."
   },
   {
    "q": "Does it support other currencies?",
    "a": "Yes, every expense can have its own currency."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Start tracking",
    "features": [
     "Manual expenses",
     "Monthly budget",
     "Charts"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Plus",
    "price": 5,
    "blurb": "Automatic",
    "features": [
     "Bank connection",
     "Goals",
     "Shared budget"
    ],
    "cta": "Get Plus",
    "highlight": true
   },
   {
    "name": "Pro",
    "price": 10,
    "blurb": "Freelancers",
    "features": [
     "Business and personal",
     "Tax reports",
     "Receipts"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Can we look at \"{item}\" together? It seems high.",
   "Sure, it is above our plan this month. Let us cut eating out a bit.",
   "OK, I will set a lower limit.",
   "Good, we are still on track."
  ]
 },
 "investing": {
  "label": "Investing, stocks and crypto",
  "faq": [
   {
    "q": "Is this financial advice?",
    "a": "No. We show your numbers and the news, and you make your own decisions."
   },
   {
    "q": "Can you trade for me?",
    "a": "No, we only read your accounts. Trading stays at your broker."
   },
   {
    "q": "Which brokers do you support?",
    "a": "Most large brokers and crypto exchanges. See the full list in Sources."
   },
   {
    "q": "How often are prices updated?",
    "a": "Every 15 minutes during market hours."
   },
   {
    "q": "Is my data safe?",
    "a": "We use read-only access and never see your password."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "One portfolio",
    "features": [
     "Two accounts",
     "Daily prices",
     "Basic charts"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Plus",
    "price": 8,
    "blurb": "All accounts",
    "features": [
     "Unlimited accounts",
     "Dividend tracker",
     "Alerts"
    ],
    "cta": "Get Plus",
    "highlight": true
   },
   {
    "name": "Pro",
    "price": 20,
    "blurb": "Deep analysis",
    "features": [
     "AI market summary",
     "Risk report",
     "Tax lots"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Did you see \"{item}\" moved today?",
   "Yes, but it is still inside our plan. No need to act.",
   "OK, I will leave it.",
   "This is not advice, just our own rules."
  ]
 },
 "sales_crm": {
  "label": "Sales, leads and CRM",
  "faq": [
   {
    "q": "Can I import my contacts?",
    "a": "Yes, from a CSV file or straight from Gmail and Outlook."
   },
   {
    "q": "Does it log emails automatically?",
    "a": "Connect your inbox and emails with a contact are added to their page."
   },
   {
    "q": "Can I change the pipeline stages?",
    "a": "Yes, rename, add or remove stages any time."
   },
   {
    "q": "Do I get reminders?",
    "a": "Every deal has a next step date and you get a reminder that morning."
   },
   {
    "q": "Is there a mobile version?",
    "a": "Yes, it works on any phone browser."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "Up to 2 users",
    "features": [
     "500 contacts",
     "One pipeline",
     "Reminders"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 25,
    "blurb": "Per user",
    "features": [
     "Unlimited contacts",
     "Email sync",
     "Sales reports"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 59,
    "blurb": "Per user",
    "features": [
     "Automations",
     "Forecasts",
     "Roles and permissions"
    ],
    "cta": "Contact sales",
    "highlight": false
   }
  ],
  "thread": [
   "Any update on \"{item}\"?",
   "Not yet. I will follow up tomorrow morning.",
   "Offer 10% if they sign this month.",
   "Will do, I will update it after the call."
  ]
 },
 "email_marketing": {
  "label": "Email marketing and newsletters tools",
  "faq": [
   {
    "q": "Can I import my list?",
    "a": "Yes, from a CSV file or from other email tools."
   },
   {
    "q": "Will my emails land in spam?",
    "a": "We check every campaign before sending and help you set up your domain."
   },
   {
    "q": "Can I send automatic emails?",
    "a": "Yes, build sequences that send by days or by what people do."
   },
   {
    "q": "How do people unsubscribe?",
    "a": "Every email has an unsubscribe link, as the law requires."
   },
   {
    "q": "Can I see who opened?",
    "a": "Yes, opens, clicks and replies for every campaign."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Up to 500 subscribers",
    "features": [
     "Campaigns",
     "Sign-up form",
     "Basic reports"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Grow",
    "price": 19,
    "blurb": "Up to 5,000 subscribers",
    "features": [
     "Automations",
     "A/B subject tests",
     "Remove our logo"
    ],
    "cta": "Try Grow",
    "highlight": true
   },
   {
    "name": "Scale",
    "price": 79,
    "blurb": "Up to 50,000 subscribers",
    "features": [
     "Dedicated sending",
     "Advanced segments",
     "Priority support"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Can we send \"{item}\" on Tuesday instead?",
   "Yes, Tuesday 9 am gets the best opens for this list.",
   "Great, schedule it.",
   "Scheduled for Tuesday 9:00."
  ]
 },
 "social_media": {
  "label": "Social media posting and growth",
  "faq": [
   {
    "q": "Which networks do you support?",
    "a": "Instagram, Facebook, LinkedIn, X, TikTok and YouTube."
   },
   {
    "q": "Can I post to many networks at once?",
    "a": "Yes, write once and change the text for each network if you want."
   },
   {
    "q": "Do you suggest the best time?",
    "a": "Yes, based on when your followers are most active."
   },
   {
    "q": "Can my team approve posts?",
    "a": "Yes, add reviewers who approve before posts go out."
   },
   {
    "q": "Can I see results?",
    "a": "Likes, comments, reach and new followers for every post."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "3 channels",
    "features": [
     "10 scheduled posts",
     "Calendar",
     "Basic stats"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 15,
    "blurb": "10 channels",
    "features": [
     "Unlimited posts",
     "Best time to post",
     "AI captions"
    ],
    "cta": "Try Pro",
    "highlight": true
   },
   {
    "name": "Agency",
    "price": 69,
    "blurb": "Many clients",
    "features": [
     "Client workspaces",
     "Approvals",
     "Client reports"
    ],
    "cta": "For agencies",
    "highlight": false
   }
  ],
  "thread": [
   "Can we move \"{item}\" to 6 pm? That is when our audience is online.",
   "Sure, moved to 18:00.",
   "Add it as a short video too?",
   "Done, scheduled both."
  ]
 },
 "seo_content": {
  "label": "SEO and content marketing",
  "faq": [
   {
    "q": "How often are rankings checked?",
    "a": "Every day for every keyword you track."
   },
   {
    "q": "Can it suggest keywords?",
    "a": "Yes, from your site and your competitors."
   },
   {
    "q": "Does it help write content?",
    "a": "Each keyword gets a brief: questions to answer and headings to use."
   },
   {
    "q": "Does it track AI search?",
    "a": "Yes, we check if AI assistants mention your pages."
   },
   {
    "q": "Can I track competitors?",
    "a": "Add up to 5 competitors and see where they rank."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "20 keywords",
    "features": [
     "Daily rankings",
     "One site",
     "Keyword ideas"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Growth",
    "price": 39,
    "blurb": "500 keywords",
    "features": [
     "Content briefs",
     "Competitors",
     "AI search tracking"
    ],
    "cta": "Try Growth",
    "highlight": true
   },
   {
    "name": "Agency",
    "price": 129,
    "blurb": "5,000 keywords",
    "features": [
     "Many sites",
     "Client reports",
     "API access"
    ],
    "cta": "For agencies",
    "highlight": false
   }
  ],
  "thread": [
   "We dropped on \"{item}\". Any idea why?",
   "A competitor updated their page. Let us refresh ours and add an example.",
   "OK, I will update it today.",
   "Great, I will check again on Friday."
  ]
 },
 "ads": {
  "label": "Ads and paid campaigns",
  "faq": [
   {
    "q": "Which ad networks do you connect?",
    "a": "Google, Meta, LinkedIn, TikTok and Microsoft Ads."
   },
   {
    "q": "Can it change my campaigns?",
    "a": "It suggests changes and you approve each one."
   },
   {
    "q": "How do you count conversions?",
    "a": "From your ad accounts, or from your site with our small script."
   },
   {
    "q": "Can I get alerts?",
    "a": "Yes, when spend jumps or conversions drop."
   },
   {
    "q": "Can I share reports with clients?",
    "a": "Yes, send a link or a weekly PDF."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "One ad account",
    "features": [
     "Daily report",
     "Spend alerts",
     "30-day history"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 49,
    "blurb": "Up to 10 accounts",
    "features": [
     "All networks",
     "Suggestions",
     "One-year history"
    ],
    "cta": "Try Pro",
    "highlight": true
   },
   {
    "name": "Agency",
    "price": 199,
    "blurb": "Unlimited accounts",
    "features": [
     "Client reports",
     "Team access",
     "API"
    ],
    "cta": "For agencies",
    "highlight": false
   }
  ],
  "thread": [
   "\"{item}\" costs too much per result. Should we pause it?",
   "Give it one more week, then we decide.",
   "OK, but lower the daily budget.",
   "Done, budget lowered."
  ]
 },
 "web_analytics": {
  "label": "Website and product analytics",
  "faq": [
   {
    "q": "How do I add it to my site?",
    "a": "Paste one line of script into your site. It takes two minutes."
   },
   {
    "q": "Do I need a cookie banner?",
    "a": "No, we do not use cookies or collect personal data."
   },
   {
    "q": "Will it slow my site?",
    "a": "No, the script is under 2 KB."
   },
   {
    "q": "Can I track goals?",
    "a": "Yes, set sign-ups, purchases or any click as a goal."
   },
   {
    "q": "Can my team see it?",
    "a": "Invite your team or share a public dashboard link."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Up to 10k views",
    "features": [
     "One site",
     "Live visitors",
     "Goals"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Growth",
    "price": 19,
    "blurb": "Up to 200k views",
    "features": [
     "10 sites",
     "Funnels",
     "Email reports"
    ],
    "cta": "Try Growth",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 69,
    "blurb": "Up to 2M views",
    "features": [
     "Unlimited sites",
     "Revenue tracking",
     "API"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Why did \"{item}\" jump on Tuesday?",
   "A post about us was shared. Look at the sources.",
   "Did it bring sign-ups?",
   "About 60, mostly to the free plan."
  ]
 },
 "monitoring": {
  "label": "Uptime, logs and errors monitoring",
  "faq": [
   {
    "q": "How do I get alerts?",
    "a": "By email, SMS, Slack or phone call, you choose for each monitor."
   },
   {
    "q": "From where do you check?",
    "a": "From 6 places around the world, so one bad network does not wake you up."
   },
   {
    "q": "Can I have a status page?",
    "a": "Yes, a public page on your own domain."
   },
   {
    "q": "Can you watch a cron job?",
    "a": "Yes, with a heartbeat. If it does not ping on time, you get an alert."
   },
   {
    "q": "How fast are checks?",
    "a": "Every 30 seconds on paid plans."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "10 monitors",
    "features": [
     "5-minute checks",
     "Email alerts",
     "Status page"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 29,
    "blurb": "100 monitors",
    "features": [
     "30-second checks",
     "SMS and Slack",
     "Heartbeats"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 99,
    "blurb": "500 monitors",
    "features": [
     "Phone calls",
     "On-call schedule",
     "Incident reports"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "\"{item}\" is slow again.",
   "Looking. The provider has a delay in Europe.",
   "Should we update the status page?",
   "Yes, posting a short note now."
  ]
 },
 "support": {
  "label": "Customer support and help desk",
  "faq": [
   {
    "q": "Which channels can I connect?",
    "a": "Email, website chat, WhatsApp and Facebook Messenger."
   },
   {
    "q": "Can AI answer simple questions?",
    "a": "Yes, it answers from your help articles and hands harder ones to a person."
   },
   {
    "q": "Can I see how fast we answer?",
    "a": "Yes, first reply time and solve time for every agent."
   },
   {
    "q": "Do customers get a help center?",
    "a": "Yes, a searchable help center on your domain."
   },
   {
    "q": "Can I use saved replies?",
    "a": "Yes, write them once and use them in one click."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "2 agents",
    "features": [
     "Shared inbox",
     "Website chat",
     "Help center"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 19,
    "blurb": "Per agent",
    "features": [
     "All channels",
     "Saved replies",
     "Reports"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "AI Plus",
    "price": 39,
    "blurb": "Per agent",
    "features": [
     "AI answers",
     "Automations",
     "SLA rules"
    ],
    "cta": "Get AI Plus",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, I need help with \"{item}\".",
   "Sorry about that! I am looking at it now.",
   "Thank you, that was fast.",
   "It is fixed. Anything else I can do?"
  ]
 },
 "feedback": {
  "label": "User feedback, surveys and reviews",
  "faq": [
   {
    "q": "How do users send feedback?",
    "a": "With a small widget in your app, by email, or from support tickets."
   },
   {
    "q": "Can users vote?",
    "a": "Yes, they vote on ideas and see the status."
   },
   {
    "q": "Do voters get updates?",
    "a": "Yes, they get an email when the status changes."
   },
   {
    "q": "Can I run surveys?",
    "a": "Yes, NPS and short surveys inside your app."
   },
   {
    "q": "Can I keep some ideas private?",
    "a": "Yes, mark any request as internal."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Start listening",
    "features": [
     "Feedback board",
     "Voting",
     "100 users"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 29,
    "blurb": "Growing products",
    "features": [
     "Public roadmap",
     "In-app widget",
     "Surveys"
    ],
    "cta": "Try Pro",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 99,
    "blurb": "Larger teams",
    "features": [
     "Integrations",
     "Private boards",
     "Custom domain"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Can we tell the voters that \"{item}\" is moving forward?",
   "Yes, change the status and everyone who voted gets an email.",
   "Doing it now.",
   "Nice, closing the loop matters."
  ]
 },
 "projects": {
  "label": "Projects, tasks and team work",
  "faq": [
   {
    "q": "Can I see tasks as a board?",
    "a": "Yes, as a list, a board, a calendar or a timeline."
   },
   {
    "q": "Can I invite clients?",
    "a": "Yes, as guests who see only their project."
   },
   {
    "q": "Does it connect to Slack?",
    "a": "Yes, get updates in Slack and create tasks from messages."
   },
   {
    "q": "Are there templates?",
    "a": "Yes, for launches, hiring, onboarding and more."
   },
   {
    "q": "Can I track time?",
    "a": "Yes, start a timer on any task."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Up to 5 people",
    "features": [
     "Unlimited tasks",
     "Board and list",
     "Mobile"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 8,
    "blurb": "Per person",
    "features": [
     "Timeline",
     "Guests",
     "Integrations"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 16,
    "blurb": "Per person",
    "features": [
     "Workload view",
     "Automations",
     "Admin controls"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Will \"{item}\" be ready by Friday?",
   "Yes, first draft tomorrow, final on Friday.",
   "Great, I will plan the next step for Monday.",
   "Perfect."
  ]
 },
 "meetings": {
  "label": "Meetings, notes and scheduling",
  "faq": [
   {
    "q": "Which meeting apps work?",
    "a": "Zoom, Google Meet and Microsoft Teams."
   },
   {
    "q": "Does it join the call?",
    "a": "Yes, a note-taker joins, or record from your computer without a bot."
   },
   {
    "q": "Which languages?",
    "a": "Over 30, including Hebrew, Spanish and French."
   },
   {
    "q": "Can I search old meetings?",
    "a": "Yes, search every word said in any meeting."
   },
   {
    "q": "Who sees my notes?",
    "a": "Only the people in the meeting, unless you share them."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Try it",
    "features": [
     "10 meetings a month",
     "Summaries",
     "Search"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 12,
    "blurb": "Per person",
    "features": [
     "Unlimited meetings",
     "Action items to tasks",
     "Booking link"
    ],
    "cta": "Try Pro",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 24,
    "blurb": "Per person",
    "features": [
     "Team library",
     "CRM sync",
     "Admin controls"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Can you share the notes from \"{item}\"?",
   "Sent. The action items are at the bottom.",
   "Great, I will start on mine.",
   "Thanks!"
  ]
 },
 "hr": {
  "label": "HR, employees and time off",
  "faq": [
   {
    "q": "Can employees see their payslips?",
    "a": "Yes, every month in their profile."
   },
   {
    "q": "How are days off counted?",
    "a": "By your company rules, and each person sees what is left."
   },
   {
    "q": "Can managers approve requests?",
    "a": "Yes, from email, Slack or the app."
   },
   {
    "q": "Is there onboarding for new hires?",
    "a": "Yes, a checklist that starts before day one."
   },
   {
    "q": "Is our data safe?",
    "a": "Data is encrypted and only HR sees salaries."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "Up to 10 people",
    "features": [
     "Employee profiles",
     "Time off",
     "Team calendar"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Growth",
    "price": 6,
    "blurb": "Per person",
    "features": [
     "Onboarding",
     "Reviews",
     "Documents"
    ],
    "cta": "Try Growth",
    "highlight": true
   },
   {
    "name": "Plus",
    "price": 10,
    "blurb": "Per person",
    "features": [
     "Payroll export",
     "Shifts",
     "Reports"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, a question about \"{item}\". Can I take 3 days off next month?",
   "Approved! It is in the team calendar.",
   "Thank you!",
   "Enjoy the break."
  ]
 },
 "jobs": {
  "label": "Jobs, hiring and careers",
  "faq": [
   {
    "q": "Is it free for candidates?",
    "a": "Yes, searching and applying is always free."
   },
   {
    "q": "Do jobs show salary?",
    "a": "Yes, every job must show a salary range."
   },
   {
    "q": "Can I save my CV?",
    "a": "Yes, and apply with one click."
   },
   {
    "q": "How do employers post a job?",
    "a": "Open the Employer side and post in 5 minutes."
   },
   {
    "q": "Can I get job alerts?",
    "a": "Yes, by email when a job matches your search."
   }
  ],
  "pricing": [
   {
    "name": "Candidate",
    "price": 0,
    "blurb": "Find a job",
    "features": [
     "All jobs",
     "One-click apply",
     "Job alerts"
    ],
    "cta": "Find jobs",
    "highlight": false
   },
   {
    "name": "Employer",
    "price": 99,
    "blurb": "Per job, 30 days",
    "features": [
     "Job post",
     "Candidate list",
     "Messages"
    ],
    "cta": "Post a job",
    "highlight": true
   },
   {
    "name": "Hiring team",
    "price": 299,
    "blurb": "Per month",
    "features": [
     "Unlimited jobs",
     "Hiring pipeline",
     "Team access"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, I applied for \"{item}\". Is it remote?",
   "Hi! Mostly remote, with one office day a month.",
   "Perfect for me. Looking forward to hearing from you.",
   "We will call you this week."
  ]
 },
 "accounting": {
  "label": "Invoices, accounting and tax",
  "faq": [
   {
    "q": "Can clients pay online?",
    "a": "Yes, every invoice has a link to pay by card or bank transfer."
   },
   {
    "q": "Can I add my logo?",
    "a": "Yes, your logo and colours on every invoice."
   },
   {
    "q": "Does it handle VAT?",
    "a": "Yes, set your VAT rate and it is added on every invoice."
   },
   {
    "q": "Can my accountant get access?",
    "a": "Invite your accountant with read-only access."
   },
   {
    "q": "Can I scan receipts?",
    "a": "Yes, take a photo and we read the amount and date."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "5 invoices a month",
    "features": [
     "Invoices",
     "Online payments",
     "Reminders"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Business",
    "price": 15,
    "blurb": "Unlimited invoices",
    "features": [
     "Receipts scanning",
     "VAT reports",
     "Accountant access"
    ],
    "cta": "Try Business",
    "highlight": true
   },
   {
    "name": "Plus",
    "price": 35,
    "blurb": "Growing teams",
    "features": [
     "Bank sync",
     "Multi-currency",
     "Team members"
    ],
    "cta": "Get Plus",
    "highlight": false
   }
  ],
  "thread": [
   "\"{item}\" is late. Should I send a reminder?",
   "Yes, the polite reminder is ready to go.",
   "Sent. Can we add a payment link?",
   "Done, the link is in the reminder."
  ]
 },
 "legal": {
  "label": "Contracts and legal",
  "faq": [
   {
    "q": "Is this legal advice?",
    "a": "No. It helps you manage and review contracts. Talk to a lawyer for advice."
   },
   {
    "q": "Can people sign online?",
    "a": "Yes, with legally binding e-signatures."
   },
   {
    "q": "Will I be reminded of renewals?",
    "a": "Yes, 90, 30 and 7 days before every renewal date."
   },
   {
    "q": "Can it find risky clauses?",
    "a": "It flags clauses that differ from your standard terms for review."
   },
   {
    "q": "Are there templates?",
    "a": "Yes, NDAs, service agreements and more, which you can edit."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "10 contracts",
    "features": [
     "Contract library",
     "E-signatures",
     "Renewal reminders"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 49,
    "blurb": "Unlimited contracts",
    "features": [
     "Templates",
     "Clause review",
     "Approvals"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "Legal",
    "price": 149,
    "blurb": "Legal teams",
    "features": [
     "Playbooks",
     "Version compare",
     "Audit trail"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Is the payment term in \"{item}\" OK?",
   "It is longer than we usually accept. I marked it and suggested a change.",
   "Good, send it back to them.",
   "Sent with our changes."
  ]
 },
 "documents": {
  "label": "Documents, PDFs and files",
  "faq": [
   {
    "q": "Which files can I upload?",
    "a": "PDF, Word, Excel, PowerPoint and photos of paper."
   },
   {
    "q": "Are my files private?",
    "a": "Yes. Files are deleted from our servers after 24 hours unless you save them."
   },
   {
    "q": "How big can a file be?",
    "a": "Up to 100 pages or 50 MB on the free plan."
   },
   {
    "q": "Does it read scans?",
    "a": "Yes, it reads text from scans and photos in over 30 languages."
   },
   {
    "q": "Can I share the result?",
    "a": "Yes, download it or send a link."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "5 files a day",
    "features": [
     "Convert and summarize",
     "Up to 100 pages",
     "Download"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 9,
    "blurb": "Unlimited files",
    "features": [
     "Batch upload",
     "Scans and photos",
     "Save to cloud"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Team",
    "price": 25,
    "blurb": "Up to 5 people",
    "features": [
     "Shared folders",
     "API",
     "Admin"
    ],
    "cta": "For teams",
    "highlight": false
   }
  ],
  "thread": [
   "Can it keep the tables when it converts \"{item}\"?",
   "Yes, every table keeps its columns.",
   "Great, trying it now.",
   "Let me know how it goes!"
  ]
 },
 "website": {
  "label": "Websites, landing pages and forms",
  "faq": [
   {
    "q": "Do I need to code?",
    "a": "No, drag blocks and type your text."
   },
   {
    "q": "Can I use my own domain?",
    "a": "Yes, on any paid plan, with free security certificate."
   },
   {
    "q": "Does it work on phones?",
    "a": "Every page adjusts to phones and tablets by itself."
   },
   {
    "q": "Can I collect sign-ups?",
    "a": "Yes, add a form and see every answer in your dashboard."
   },
   {
    "q": "Is it good for Google?",
    "a": "Pages are fast and you can set titles and descriptions for search."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "One site",
    "features": [
     "Our subdomain",
     "Templates",
     "Forms"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 12,
    "blurb": "Your own domain",
    "features": [
     "Custom domain",
     "Remove our logo",
     "Analytics"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 29,
    "blurb": "Many sites",
    "features": [
     "10 sites",
     "Team editing",
     "A/B tests"
    ],
    "cta": "Get Business",
    "highlight": false
   }
  ],
  "thread": [
   "Can \"{item}\" use my own domain?",
   "Yes, add it in Settings and we set up the security certificate for you.",
   "Done, it works!",
   "Great, your page is live."
  ]
 },
 "ecommerce": {
  "label": "Online stores and e-commerce",
  "faq": [
   {
    "q": "How long does shipping take?",
    "a": "2 to 4 business days in Israel, 7 to 14 days abroad."
   },
   {
    "q": "Can I return an item?",
    "a": "Yes, within 30 days if it is unused."
   },
   {
    "q": "Is shipping free?",
    "a": "Yes, on orders over 50."
   },
   {
    "q": "Do you ship abroad?",
    "a": "Yes, to over 40 countries."
   },
   {
    "q": "How do I track my order?",
    "a": "You get a tracking link by email when it ships."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "5% per sale",
    "features": [
     "Up to 20 products",
     "Checkout",
     "Order emails"
    ],
    "cta": "Open a store",
    "highlight": false
   },
   {
    "name": "Store",
    "price": 29,
    "blurb": "2% per sale",
    "features": [
     "Unlimited products",
     "Discount codes",
     "Abandoned cart emails"
    ],
    "cta": "Try Store",
    "highlight": true
   },
   {
    "name": "Brand",
    "price": 79,
    "blurb": "0.5% per sale",
    "features": [
     "Your domain",
     "Inventory sync",
     "Reports"
    ],
    "cta": "Get Brand",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, does \"{item}\" run large?",
   "A little. If you are between sizes, take the smaller one.",
   "Thanks, ordering now.",
   "Great choice! It ships tomorrow."
  ]
 },
 "freelance": {
  "label": "Experts, freelancers and agencies",
  "faq": [
   {
    "q": "How are experts checked?",
    "a": "We review portfolios and past clients before anyone can sell."
   },
   {
    "q": "When does the expert get paid?",
    "a": "Your payment is held until you approve the work."
   },
   {
    "q": "What if I am not happy?",
    "a": "Ask for the changes included, or open a request for a refund."
   },
   {
    "q": "Can I hire for a longer project?",
    "a": "Yes, ask the expert for a custom offer in Messages."
   },
   {
    "q": "How do I become an expert?",
    "a": "Apply with your portfolio. We answer within 3 days."
   }
  ],
  "pricing": [
   {
    "name": "Client",
    "price": 0,
    "blurb": "Hire experts",
    "features": [
     "Browse services",
     "Safe payment",
     "Messages"
    ],
    "cta": "Find an expert",
    "highlight": false
   },
   {
    "name": "Expert",
    "price": 0,
    "blurb": "15% per order",
    "features": [
     "Your services page",
     "Orders and files",
     "Paid on approval"
    ],
    "cta": "Apply",
    "highlight": true
   },
   {
    "name": "Agency",
    "price": 49,
    "blurb": "Teams of experts",
    "features": [
     "Lower 8% fee",
     "Team members",
     "Featured profile"
    ],
    "cta": "For agencies",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, can you deliver \"{item}\" a bit sooner?",
   "Yes, for a small rush fee.",
   "Deal, ordering now.",
   "Great, I will send a short brief form right away."
  ]
 },
 "digital_goods": {
  "label": "Digital products and creator stores",
  "faq": [
   {
    "q": "How do I get my files?",
    "a": "Right after paying, from the download page and by email."
   },
   {
    "q": "Can I use them for client work?",
    "a": "Yes, the standard license covers client work. Reselling the files is not allowed."
   },
   {
    "q": "Do I get updates?",
    "a": "Yes, free updates for every product you buy."
   },
   {
    "q": "How do I sell my products?",
    "a": "Open the Creator side, upload your files and set a price."
   },
   {
    "q": "What does it cost creators?",
    "a": "10% per sale. No monthly fee on the free plan."
   }
  ],
  "pricing": [
   {
    "name": "Buyer",
    "price": 0,
    "blurb": "Shop products",
    "features": [
     "Instant downloads",
     "Free updates",
     "Message creators"
    ],
    "cta": "Browse",
    "highlight": false
   },
   {
    "name": "Creator",
    "price": 0,
    "blurb": "10% per sale",
    "features": [
     "Your store page",
     "Unlimited products",
     "Weekly payouts"
    ],
    "cta": "Start selling",
    "highlight": true
   },
   {
    "name": "Creator Pro",
    "price": 19,
    "blurb": "3% per sale",
    "features": [
     "Your domain",
     "Discount codes",
     "Email your buyers"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, does \"{item}\" work with the latest version?",
   "Yes, I updated it last month.",
   "Buying it now, thanks.",
   "Enjoy! Tell me if you need help."
  ]
 },
 "dev_api": {
  "label": "APIs and developer services",
  "faq": [
   {
    "q": "How do I get an API key?",
    "a": "Sign up and create a key in API keys. It takes a minute."
   },
   {
    "q": "Which languages have an SDK?",
    "a": "JavaScript, Python, Go and Ruby. Any language works with plain HTTP."
   },
   {
    "q": "What are the limits?",
    "a": "10 requests per second on free, 100 on paid plans."
   },
   {
    "q": "Do you have webhooks?",
    "a": "Yes, get events sent to your server as they happen."
   },
   {
    "q": "Is there a status page?",
    "a": "Yes, with uptime for every region."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "10k requests a month",
    "features": [
     "All endpoints",
     "Community support",
     "1 project"
    ],
    "cta": "Get an API key",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 29,
    "blurb": "500k requests a month",
    "features": [
     "Webhooks",
     "10 projects",
     "Email support"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Scale",
    "price": 199,
    "blurb": "10M requests a month",
    "features": [
     "Higher limits",
     "SLA 99.95%",
     "Dedicated support"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Getting errors on \"{item}\" since this morning.",
   "You hit the rate limit. Want me to raise it for today?",
   "Yes please, it is launch day.",
   "Raised until midnight. Good luck!"
  ]
 },
 "code_qa": {
  "label": "Code review, testing and QA",
  "faq": [
   {
    "q": "How does it connect?",
    "a": "Install the GitHub or GitLab app and choose repositories."
   },
   {
    "q": "Does it store my code?",
    "a": "No. Code is read for the review and not kept."
   },
   {
    "q": "Which languages?",
    "a": "All major ones: TypeScript, Python, Go, Java, Ruby and more."
   },
   {
    "q": "Can it run tests?",
    "a": "Yes, it can write missing tests and run your test suite."
   },
   {
    "q": "Can I set our own rules?",
    "a": "Yes, write rules in plain words and it checks every pull request."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Open source",
    "features": [
     "Public repositories",
     "Reviews on every PR",
     "Community support"
    ],
    "cta": "Install free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 15,
    "blurb": "Per developer",
    "features": [
     "Private repositories",
     "Custom rules",
     "Test writing"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "Enterprise",
    "price": 40,
    "blurb": "Per developer",
    "features": [
     "Self-hosted",
     "SSO",
     "Audit logs"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "The review on \"{item}\" flagged a problem. Is it real?",
   "Yes, the same event could run twice. Save its id and skip repeats.",
   "Got it, pushing a fix.",
   "Nice, the review runs again on your push."
  ]
 },
 "security": {
  "label": "Security and privacy",
  "faq": [
   {
    "q": "Is the testing safe for production?",
    "a": "Yes, tests are gentle and never change or delete data."
   },
   {
    "q": "How often do you scan?",
    "a": "Every day, and right after each new release if you connect your pipeline."
   },
   {
    "q": "Do I get fix steps?",
    "a": "Every finding comes with clear steps to fix it."
   },
   {
    "q": "Does it help with compliance?",
    "a": "Yes, reports map findings to SOC 2 and ISO 27001."
   },
   {
    "q": "Where does it run?",
    "a": "In our cloud, or inside your own environment on the Enterprise plan."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "One domain",
    "features": [
     "Weekly scan",
     "Fix steps",
     "Email alerts"
    ],
    "cta": "Scan free",
    "highlight": false
   },
   {
    "name": "Team",
    "price": 99,
    "blurb": "10 domains",
    "features": [
     "Daily scans",
     "Pipeline checks",
     "Slack alerts"
    ],
    "cta": "Try Team",
    "highlight": true
   },
   {
    "name": "Enterprise",
    "price": 499,
    "blurb": "Unlimited",
    "features": [
     "Runs in your cloud",
     "Compliance reports",
     "Expert review"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "Is the finding on \"{item}\" real or a false alarm?",
   "Real. Please fix it today, the steps are in the finding.",
   "Fixing it now.",
   "Thanks, I will re-test in an hour."
  ]
 },
 "automation": {
  "label": "Automations and workflows",
  "faq": [
   {
    "q": "Do I need to code?",
    "a": "No, pick a trigger and actions from lists."
   },
   {
    "q": "How many apps can I connect?",
    "a": "Over 300, and any app with a webhook."
   },
   {
    "q": "What if a step fails?",
    "a": "We retry, tell you why in plain words, and you can run it again."
   },
   {
    "q": "Are there ready templates?",
    "a": "Yes, hundreds, by team and by app."
   },
   {
    "q": "How are runs counted?",
    "a": "Each time a workflow starts counts as one run."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "100 runs a month",
    "features": [
     "5 workflows",
     "Two-step workflows",
     "Templates"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 19,
    "blurb": "2,000 runs a month",
    "features": [
     "Unlimited workflows",
     "Multi-step and filters",
     "Error alerts"
    ],
    "cta": "Try Pro",
    "highlight": true
   },
   {
    "name": "Team",
    "price": 69,
    "blurb": "20,000 runs a month",
    "features": [
     "Shared workflows",
     "Roles",
     "Priority runs"
    ],
    "cta": "For teams",
    "highlight": false
   }
  ],
  "thread": [
   "\"{item}\" shows an error.",
   "One of the app logins expired. Reconnect it and it runs again.",
   "Reconnected, it works.",
   "Great, the missed runs were sent too."
  ]
 },
 "ai_agents": {
  "label": "AI agents and assistants",
  "faq": [
   {
    "q": "Will it act without asking?",
    "a": "No. Anything that sends, buys or deletes waits for your approval."
   },
   {
    "q": "Which tools can it use?",
    "a": "Web search, your email, calendar, documents and 50 more apps you connect."
   },
   {
    "q": "Can I see what it did?",
    "a": "Every step is listed with what it read and what it did."
   },
   {
    "q": "Is my data private?",
    "a": "Your data is not used to train models."
   },
   {
    "q": "What if it gets stuck?",
    "a": "It tells you what is missing and asks you."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "20 tasks a month",
    "features": [
     "Web research",
     "Step log",
     "Approvals"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 20,
    "blurb": "500 tasks a month",
    "features": [
     "Connect your apps",
     "Scheduled tasks",
     "Memory"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Team",
    "price": 40,
    "blurb": "Per person",
    "features": [
     "Shared agents",
     "Admin controls",
     "Audit log"
    ],
    "cta": "For teams",
    "highlight": false
   }
  ],
  "thread": [
   "Will \"{item}\" send anything without asking me?",
   "No. Anything that sends, buys or deletes waits for your OK.",
   "Perfect, that is what I want.",
   "You will see it under \"Needs approval\"."
  ]
 },
 "ai_writing": {
  "label": "AI writing and content",
  "faq": [
   {
    "q": "Does it sound like a robot?",
    "a": "Choose a tone or teach it your voice with samples."
   },
   {
    "q": "Which languages?",
    "a": "Over 25, including Hebrew."
   },
   {
    "q": "Is the text original?",
    "a": "Yes, every draft is written fresh, and you can check for plagiarism."
   },
   {
    "q": "Can I edit the draft?",
    "a": "Yes, edit it yourself or ask for changes like \"shorter\"."
   },
   {
    "q": "Who owns the text?",
    "a": "You do."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "2,000 words a month",
    "features": [
     "All templates",
     "5 tones",
     "Edit with AI"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 15,
    "blurb": "Unlimited words",
    "features": [
     "Your brand voice",
     "Plagiarism check",
     "25 languages"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Team",
    "price": 39,
    "blurb": "Up to 5 people",
    "features": [
     "Shared voices",
     "Approvals",
     "API"
    ],
    "cta": "For teams",
    "highlight": false
   }
  ],
  "thread": [
   "Can \"{item}\" sound more like me?",
   "Yes, paste three things you wrote and it learns your style.",
   "Did it, sounds like me now.",
   "Great!"
  ]
 },
 "ai_images": {
  "label": "AI images, photos and design",
  "faq": [
   {
    "q": "Can I use images for business?",
    "a": "Yes, every image you make is yours, including business use."
   },
   {
    "q": "Can I upload my own photos?",
    "a": "Yes, to edit them, remove backgrounds or change the style."
   },
   {
    "q": "What sizes can I get?",
    "a": "Square, portrait, wide, or any size up to 4K."
   },
   {
    "q": "Can it make real people?",
    "a": "Only from photos of yourself. We do not make images of other real people."
   },
   {
    "q": "How fast is it?",
    "a": "Most images are ready in under 10 seconds."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "25 images a month",
    "features": [
     "All styles",
     "Standard size",
     "Background removal"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 12,
    "blurb": "1,000 images a month",
    "features": [
     "4K size",
     "Upload and edit",
     "No watermark"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Studio",
    "price": 39,
    "blurb": "Unlimited",
    "features": [
     "Brand styles",
     "Team library",
     "API"
    ],
    "cta": "Get Studio",
    "highlight": false
   }
  ],
  "thread": [
   "Can I use \"{item}\" on my website?",
   "Yes, every image you make is yours, also for business.",
   "Great, thanks.",
   "Enjoy!"
  ]
 },
 "video": {
  "label": "Video creation and editing",
  "faq": [
   {
    "q": "Do I need editing skills?",
    "a": "No, edit by changing the text and the video follows."
   },
   {
    "q": "Can it add subtitles?",
    "a": "Yes, in over 30 languages, styled to your brand."
   },
   {
    "q": "Which formats can I export?",
    "a": "Wide for YouTube, vertical for Reels and TikTok, square for feeds."
   },
   {
    "q": "Can I record my screen?",
    "a": "Yes, record your screen and camera together in the browser."
   },
   {
    "q": "How long can a video be?",
    "a": "Up to 2 hours on paid plans."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "10 minutes a month",
    "features": [
     "Edit by text",
     "Subtitles",
     "720p export"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Creator",
    "price": 18,
    "blurb": "10 hours a month",
    "features": [
     "4K export",
     "Auto clips",
     "No watermark"
    ],
    "cta": "Go Creator",
    "highlight": true
   },
   {
    "name": "Team",
    "price": 45,
    "blurb": "Per person",
    "features": [
     "Brand kit",
     "Shared library",
     "Review links"
    ],
    "cta": "For teams",
    "highlight": false
   }
  ],
  "thread": [
   "Can \"{item}\" get Hebrew subtitles?",
   "Yes, choose Hebrew in Subtitles and they are written from the audio.",
   "Wow, it even got the names right.",
   "You can fix any word by clicking it."
  ]
 },
 "music": {
  "label": "Music, audio and podcasts",
  "faq": [
   {
    "q": "Can I use tracks commercially?",
    "a": "Yes, on paid plans, including ads and monetized videos."
   },
   {
    "q": "Can I set the length?",
    "a": "Yes, from 5 seconds to 5 minutes, and the track ends naturally."
   },
   {
    "q": "Can I add vocals?",
    "a": "Yes, with your own lyrics in English and 10 more languages."
   },
   {
    "q": "Which file types?",
    "a": "MP3 and WAV, plus separate stems on Pro."
   },
   {
    "q": "Can I make songs like a famous artist?",
    "a": "No, we do not copy real artists or their voices."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "10 tracks a month",
    "features": [
     "All genres",
     "MP3",
     "Personal use"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Creator",
    "price": 10,
    "blurb": "200 tracks a month",
    "features": [
     "Commercial use",
     "WAV",
     "Custom length"
    ],
    "cta": "Go Creator",
    "highlight": true
   },
   {
    "name": "Pro",
    "price": 30,
    "blurb": "Unlimited",
    "features": [
     "Stems",
     "Vocals",
     "API"
    ],
    "cta": "Go Pro",
    "highlight": false
   }
  ],
  "thread": [
   "Can I use \"{item}\" in my YouTube videos?",
   "Yes, it is royalty free, also in monetized videos.",
   "Perfect!",
   "Have fun creating!"
  ]
 },
 "translation": {
  "label": "Translation and languages",
  "faq": [
   {
    "q": "How many languages?",
    "a": "Over 100, including Hebrew and Arabic."
   },
   {
    "q": "Does it keep formatting?",
    "a": "Yes, files come back with the same layout."
   },
   {
    "q": "Can I keep words untranslated?",
    "a": "Yes, add them to your glossary."
   },
   {
    "q": "Is it accurate for legal texts?",
    "a": "It is a strong first draft. Have a professional check legal or medical texts."
   },
   {
    "q": "Does it work offline?",
    "a": "Saved phrases and cards work offline in the app."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "5,000 words a month",
    "features": [
     "100 languages",
     "Text and files",
     "Glossary"
    ],
    "cta": "Try free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 12,
    "blurb": "200,000 words a month",
    "features": [
     "Keep formatting",
     "Tone control",
     "Offline phrases"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Business",
    "price": 49,
    "blurb": "Teams",
    "features": [
     "Shared glossary",
     "Website translation",
     "API"
    ],
    "cta": "For business",
    "highlight": false
   }
  ],
  "thread": [
   "Can \"{item}\" keep our product names in English?",
   "Yes, add them to the glossary and they stay as they are.",
   "Done, looks right now.",
   "Great!"
  ]
 },
 "publication": {
  "label": "Newsletters, blogs and media",
  "faq": [
   {
    "q": "How often do you publish?",
    "a": "Every Tuesday, with a bonus post for paid readers on Fridays."
   },
   {
    "q": "What do paid readers get?",
    "a": "Every post, the full archive and a monthly live Q&A."
   },
   {
    "q": "Can I read in the app?",
    "a": "Yes, or by email, whichever you like."
   },
   {
    "q": "Can I cancel any time?",
    "a": "Yes, in one click from your account."
   },
   {
    "q": "Can I suggest a guest?",
    "a": "Yes, reply to any email with your idea."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Weekly posts",
    "features": [
     "Tuesday posts",
     "Comments",
     "Email or app"
    ],
    "cta": "Subscribe",
    "highlight": false
   },
   {
    "name": "Paid",
    "price": 8,
    "blurb": "Everything",
    "features": [
     "All posts",
     "Full archive",
     "Monthly live Q&A"
    ],
    "cta": "Go paid",
    "highlight": true
   },
   {
    "name": "Founding member",
    "price": 25,
    "blurb": "Support the work",
    "features": [
     "Everything in Paid",
     "Name in the credits",
     "1:1 call each year"
    ],
    "cta": "Become a founder",
    "highlight": false
   }
  ],
  "thread": [
   "Loved \"{item}\". Will there be a follow-up?",
   "Yes! One is planned for next month.",
   "Cannot wait.",
   "Thanks for reading!"
  ]
 },
 "research": {
  "label": "Research, science and knowledge",
  "faq": [
   {
    "q": "Where do the studies come from?",
    "a": "From peer-reviewed journals. Every summary names the source."
   },
   {
    "q": "What does \"strength of evidence\" mean?",
    "a": "How sure science is, based on how many good studies agree."
   },
   {
    "q": "Is this medical advice?",
    "a": "No. Talk to your doctor before changing treatment."
   },
   {
    "q": "How often is it updated?",
    "a": "New summaries every week, and old ones are updated when new studies appear."
   },
   {
    "q": "Can I suggest a topic?",
    "a": "Yes, members vote on the next topics."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Weekly summaries",
    "features": [
     "5 summaries a month",
     "Weekly email",
     "Search"
    ],
    "cta": "Join free",
    "highlight": false
   },
   {
    "name": "Member",
    "price": 7,
    "blurb": "Everything",
    "features": [
     "All summaries",
     "Full archive",
     "Topic voting"
    ],
    "cta": "Become a member",
    "highlight": true
   },
   {
    "name": "Clinician",
    "price": 19,
    "blurb": "For professionals",
    "features": [
     "Printable handouts",
     "Source PDFs",
     "Team access"
    ],
    "cta": "For clinicians",
    "highlight": false
   }
  ],
  "thread": [
   "Is \"{item}\" about healthy adults only?",
   "Mostly, with a smaller group of patients. Both saw the effect.",
   "Thanks, very helpful.",
   "The full method is under the summary."
  ]
 },
 "community": {
  "label": "Online communities and forums",
  "faq": [
   {
    "q": "Who can join?",
    "a": "Anyone. Some groups ask a short question before you join."
   },
   {
    "q": "How do votes work?",
    "a": "Members vote posts up, and the most useful rise to the top."
   },
   {
    "q": "Are there rules?",
    "a": "Be kind, no spam, no self-promotion outside Show and tell."
   },
   {
    "q": "Can I get updates?",
    "a": "Yes, a weekly digest of the top posts by email."
   },
   {
    "q": "Can I start my own group?",
    "a": "Yes, members with 50 points can create a group."
   }
  ],
  "pricing": [
   {
    "name": "Member",
    "price": 0,
    "blurb": "Join the talk",
    "features": [
     "Post and comment",
     "Vote",
     "Weekly digest"
    ],
    "cta": "Join free",
    "highlight": false
   },
   {
    "name": "Supporter",
    "price": 5,
    "blurb": "Support the community",
    "features": [
     "Supporter badge",
     "Private groups",
     "Early event seats"
    ],
    "cta": "Support us",
    "highlight": true
   },
   {
    "name": "Host",
    "price": 29,
    "blurb": "Run your own community",
    "features": [
     "Your space",
     "Your domain",
     "Member analytics"
    ],
    "cta": "Start a community",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, I really liked \"{item}\". Want to talk about it?",
   "Sure! I am free Thursday evening.",
   "Great, I will send a call link.",
   "Talk then!"
  ]
 },
 "startups": {
  "label": "Startups, founders and investors",
  "faq": [
   {
    "q": "Who are the investors?",
    "a": "Angels and funds that we check before they can message founders."
   },
   {
    "q": "Is it free for founders?",
    "a": "Yes, creating a profile and getting intros is free."
   },
   {
    "q": "Who can see my deck?",
    "a": "Only investors you approve."
   },
   {
    "q": "How do intros work?",
    "a": "An investor asks, you accept, and you get each other's email."
   },
   {
    "q": "Do you take a share?",
    "a": "No, we never take equity or a success fee."
   }
  ],
  "pricing": [
   {
    "name": "Founder",
    "price": 0,
    "blurb": "Get seen",
    "features": [
     "Startup profile",
     "Investor intros",
     "Deck sharing"
    ],
    "cta": "Add your startup",
    "highlight": false
   },
   {
    "name": "Founder Pro",
    "price": 29,
    "blurb": "Raise faster",
    "features": [
     "Featured profile",
     "Deck analytics",
     "Investor CRM"
    ],
    "cta": "Go Pro",
    "highlight": true
   },
   {
    "name": "Investor",
    "price": 99,
    "blurb": "Deal flow",
    "features": [
     "All startups",
     "Filters and alerts",
     "Team seats"
    ],
    "cta": "Join as investor",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, I saw \"{item}\". Can you share the deck?",
   "Of course! Sending it now. Free for a call next week?",
   "Tuesday at 4?",
   "Booked. Thank you!"
  ]
 },
 "games": {
  "label": "Games and gaming",
  "faq": [
   {
    "q": "Is it free to play?",
    "a": "Yes, all games are free. Plus removes ads and adds extra modes."
   },
   {
    "q": "Can I play with friends?",
    "a": "Yes, invite friends with a link to any game."
   },
   {
    "q": "How does the leaderboard work?",
    "a": "You get points for wins and streaks. It resets every month."
   },
   {
    "q": "Can I play on my phone?",
    "a": "Yes, on any phone or computer."
   },
   {
    "q": "What about cheating?",
    "a": "We check for cheating and remove players who do it."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "Play everything",
    "features": [
     "All games",
     "Leaderboards",
     "Friends"
    ],
    "cta": "Play free",
    "highlight": false
   },
   {
    "name": "Plus",
    "price": 4,
    "blurb": "No ads",
    "features": [
     "No ads",
     "Extra modes",
     "Game history"
    ],
    "cta": "Get Plus",
    "highlight": true
   },
   {
    "name": "Clubs",
    "price": 19,
    "blurb": "For groups",
    "features": [
     "Private tournaments",
     "Club leaderboard",
     "Custom questions"
    ],
    "cta": "Start a club",
    "highlight": false
   }
  ],
  "thread": [
   "GG in \"{item}\"! Rematch?",
   "Ha, you got lucky. Yes, now!",
   "Sending the challenge.",
   "Accepted."
  ]
 },
 "mobility": {
  "label": "Cars, rides and getting around",
  "faq": [
   {
    "q": "Is it safe?",
    "a": "Every driver confirms ID and licence, and riders leave reviews."
   },
   {
    "q": "How do I pay?",
    "a": "In the app before the ride. The driver gets paid after."
   },
   {
    "q": "What if the driver cancels?",
    "a": "You get a full refund and we suggest other rides."
   },
   {
    "q": "Can I set up a regular ride?",
    "a": "Yes, drivers can repeat a ride every weekday."
   },
   {
    "q": "Can I bring luggage?",
    "a": "Each ride says how much room there is."
   }
  ],
  "pricing": [
   {
    "name": "Rider",
    "price": 0,
    "blurb": "Find rides",
    "features": [
     "Search rides",
     "Pay in the app",
     "Reviews"
    ],
    "cta": "Find a ride",
    "highlight": false
   },
   {
    "name": "Driver",
    "price": 0,
    "blurb": "10% per seat",
    "features": [
     "Offer rides",
     "Regular rides",
     "Weekly payouts"
    ],
    "cta": "Offer a ride",
    "highlight": true
   },
   {
    "name": "Company",
    "price": 99,
    "blurb": "Commute program",
    "features": [
     "Rides for employees",
     "Commute report",
     "Parking savings"
    ],
    "cta": "For companies",
    "highlight": false
   }
  ],
  "thread": [
   "Hi! For \"{item}\", can you pick me up at the station?",
   "Yes, I will be there 5 minutes early.",
   "Perfect, see you tomorrow.",
   "See you!"
  ]
 },
 "nonprofit": {
  "label": "Nonprofits, volunteering and donations",
  "faq": [
   {
    "q": "Do I need experience?",
    "a": "No. Each opportunity says what you need, and most need nothing."
   },
   {
    "q": "Can I volunteer with my company?",
    "a": "Yes, book a group day for your team."
   },
   {
    "q": "Can I donate too?",
    "a": "Yes, every organization page has a donate button."
   },
   {
    "q": "Are the organizations checked?",
    "a": "Yes, every one is a registered nonprofit."
   },
   {
    "q": "Do I get a record of my hours?",
    "a": "Yes, your profile counts your hours."
   }
  ],
  "pricing": [
   {
    "name": "Volunteer",
    "price": 0,
    "blurb": "Always free",
    "features": [
     "All opportunities",
     "Hours record",
     "Reminders"
    ],
    "cta": "Find a way to help",
    "highlight": false
   },
   {
    "name": "Nonprofit",
    "price": 0,
    "blurb": "Free for nonprofits",
    "features": [
     "Post opportunities",
     "Volunteer list",
     "Donations page"
    ],
    "cta": "Register a nonprofit",
    "highlight": true
   },
   {
    "name": "Company",
    "price": 149,
    "blurb": "Team volunteering",
    "features": [
     "Group days",
     "Impact report",
     "Matching donations"
    ],
    "cta": "For companies",
    "highlight": false
   }
  ],
  "thread": [
   "Hi, can I bring my teenage son to \"{item}\"?",
   "Yes, kids over 12 are welcome with a parent.",
   "Great, signing up both of us.",
   "Thank you! See you there."
  ]
 },
 "logistics": {
  "label": "Delivery, inventory and operations",
  "faq": [
   {
    "q": "Do drivers need an app?",
    "a": "They use any phone browser to see orders and mark them delivered."
   },
   {
    "q": "Can customers track deliveries?",
    "a": "Yes, they get a live tracking link by text."
   },
   {
    "q": "Does it plan routes?",
    "a": "Yes, it orders stops to save time and fuel."
   },
   {
    "q": "How do stock alerts work?",
    "a": "Set a reorder level and get an alert when stock goes below it."
   },
   {
    "q": "Can I connect my store?",
    "a": "Yes, orders come in from Shopify, WooCommerce and others."
   }
  ],
  "pricing": [
   {
    "name": "Starter",
    "price": 0,
    "blurb": "2 drivers",
    "features": [
     "Orders",
     "Driver view",
     "Delivery proof"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Business",
    "price": 49,
    "blurb": "15 drivers",
    "features": [
     "Route planning",
     "Customer tracking",
     "Stock alerts"
    ],
    "cta": "Try Business",
    "highlight": true
   },
   {
    "name": "Fleet",
    "price": 149,
    "blurb": "Unlimited drivers",
    "features": [
     "Many depots",
     "Reports",
     "API"
    ],
    "cta": "Contact us",
    "highlight": false
   }
  ],
  "thread": [
   "There is a problem with \"{item}\". The customer says something is missing.",
   "The driver is checking the van now.",
   "Thanks, please call the customer.",
   "Calling now."
  ]
 },
 "site_widgets": {
  "label": "Widgets and popups on websites",
  "faq": [
   {
    "q": "How do I add it to my site?",
    "a": "Paste one line of code, or install our app for Shopify, Wix or WordPress."
   },
   {
    "q": "Will it slow my site?",
    "a": "No, it loads after your page, and is under 10 KB."
   },
   {
    "q": "Can I change the look?",
    "a": "Yes, colours, position and text, with a live preview."
   },
   {
    "q": "Can I show it on some pages only?",
    "a": "Yes, choose pages or rules like \"after 10 seconds\"."
   },
   {
    "q": "Are purchase popups real?",
    "a": "Yes, they only show real orders from your store."
   }
  ],
  "pricing": [
   {
    "name": "Free",
    "price": 0,
    "blurb": "1,000 views a month",
    "features": [
     "2 widgets",
     "All types",
     "Basic stats"
    ],
    "cta": "Start free",
    "highlight": false
   },
   {
    "name": "Pro",
    "price": 19,
    "blurb": "50,000 views a month",
    "features": [
     "Unlimited widgets",
     "Page rules",
     "Remove our logo"
    ],
    "cta": "Try Pro",
    "highlight": true
   },
   {
    "name": "Scale",
    "price": 59,
    "blurb": "500,000 views a month",
    "features": [
     "A/B tests",
     "Many sites",
     "Priority support"
    ],
    "cta": "Get Scale",
    "highlight": false
   }
  ],
  "thread": [
   "How do I add \"{item}\" to my store?",
   "Install our app for your store and it is added for you.",
   "Done, I can see it live.",
   "Great, the first numbers show up in an hour."
  ]
 }
};
