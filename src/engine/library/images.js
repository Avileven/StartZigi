// @ts-check
// StartZig Demo Lab - our picture library
// Created: 2026-12-28
// Target path in the project: src/engine/library/images.js
//
// Founder, 28.12: the default pictures were ugly (a random photo service that mostly failed, then drawn squares).
// Now every picture comes from this library: about 320 good photos in 40 topics (food, fitness, travel, music, ...),
// picked by hand from Unsplash (free to use, also commercially; Unsplash License). The demo picks the topic from
// the idea and the kind of thing, and the person can swap any picture for another from the library, or upload one.
//
// Where the files are: once the owner presses "Import" on /lab/images, our server copies each photo in two sizes
// (480 and 1400 wide) into our own Supabase storage (bucket "lab-images"), and the demo loads them from there.
// Before that, or if a file is missing, the same photo loads from Unsplash's image server; if that fails too, a
// plain colour shows (no more drawn squares).
//
// Changed 2026-12-30 (founder: too many ordinary photos, "this is not the 2000s"; a photo of a crowd hugging on an
// idea-sharing platform looked like a disaster): photos only where they show something real (food, travel, pets,
// homes, products...). Topics that are ideas rather than things (community, work, team, data, money, code, AI)
// get an abstract drawing in the demo's own colours instead (kit.jsx Abstract), with a shape that fits the
// topic. The same photo is not repeated on a page: the hero takes the first, the records the next ones in order.

/** topic -> [unsplash photo id, what it shows] */
export const LIBRARY = {
  food: [["1546069901-ba9599a7e63c", "Vegetable and meat bowl"], ["1512621776951-a57141f2eefd", "Bowl of vegetable salads"], ["1767277672167-18105701959b", "Healthy breakfast bowls"], ["1482049016688-2d3e1b311543", "Sandwich with boiled egg"], ["1540189549336-e6e99c3679fe", "Salad with olives and cheese"], ["1490645935967-10de6ba17061", "Poached egg with vegetables"], ["1414235077428-338989a2e8c0", "Dish on a white plate"], ["1498837167922-ddd27525d352", "Vegetables"]],
  bakery: [["1623334044303-241021148842", "Croissants on a table"], ["1568254183919-78a4f43a2877", "Breads on display shelf"], ["1773492136203-7d3decae79aa", "Donuts in a bakery case"], ["1583338917451-face2751d8d5", "Fruit tarts and chocolate cakes"], ["1563729784474-d77dbb933a9e", "Baked cupcake"], ["1517686469429-8bdb88b9f907", "Making dough with rolling pin"], ["1608198093002-ad4e005484ec", "Bread in a wicker basket"], ["1767939409311-fa76713560cb", "Donuts and pastries on shelves"]],
  cafe: [["1783949247747-210d1403da8a", "Cozy cafe interior"], ["1447933601403-0c6688de566e", "Coffee beans"], ["1762449871044-f74f67f57999", "Iced coffee in sunlight"], ["1542372147193-a7aca54189cd", "Latte, croissant and book"], ["1509042239860-f550ce710b93", "Coffee mug on a table"], ["1511920170033-f8396924c348", "Latte, ground coffee and beans"], ["1769114474398-a7aef0625ef0", "Barista in a sunlit cafe"], ["1768405942827-4d15f4a1b32a", "People working in a modern cafe"]],
  restaurant: [["1517248135467-4c7edcad34c4", "Pub room in daylight"], ["1766832255363-c9f060ade8b0", "Elegant dining tables"], ["1772119044027-04e80adeda6b", "Tables outside a Parisian restaurant"], ["1555396273-367ea4eb4db5", "Rustic cafe interior"], ["1765448054070-0a37ade9477e", "Orange booths in a diner"], ["1556742205-e10c9486e506", "Chopsticks in a bowl"], ["1779287043213-9eae051828ad", "Drinks and food at a bar"], ["1414235077428-338989a2e8c0", "Plated dish"]],
  fitness: [["1517836357463-d25dfeac3438", "About to lift a barbell"], ["1534438327276-14e5300c3a48", "Woman among exercise equipment"], ["1571902943202-507ec2618e8f", "Gym equipment"], ["1571019613454-1cb2f99b2d8b", "Woman exercising indoors"], ["1583454110551-21f2fa2afe61", "Holding a dumbbell"], ["1599058917212-d750089bc07e", "Battle ropes outdoors"], ["1758506971986-b0d0edebd8d5", "Running in the city"], ["1759674861540-afed9f86f94a", "Runners in a race"]],
  wellness: [["1544367567-0f2fcb009e0b", "Yoga silhouette"], ["1506126613408-eca07ce68773", "Meditating on a wooden floor"], ["1758274535230-3641d0632878", "Yoga in a park at sunset"], ["1552196563-55cd4e45efb3", "Woman performing yoga"], ["1775169726139-82f78b87b8a4", "Meditating by the ocean"], ["1599901860904-17e6ed7083a0", "Stretching on the floor"], ["1575052814086-f385e2e2ad1b", "Woman doing yoga"], ["1552196527-bffef41ef674", "Stretching arms"]],
  sleep: [["1531353826977-0941b4779a1c", "Sleeping under blankets"], ["1758273239813-cecda76c6c19", "Sleeping in a white bed"], ["1541781774459-bb2af2f05b55", "Cat sleeping under a comforter"], ["1779364867798-386fb7213a2c", "Bed and lamp in morning sun"], ["1585128719715-46776b56a0d1", "Globe lamp and clock on nightstand"], ["1773298827579-2bfdf838762b", "Sleeping under a soft blanket"], ["1552650272-b8a34e21bc4b", "Stretching on a white bed"], ["1666934209818-cd6a6d08bd8d", "Woman lying in bed"]],
  health: [["1758691463582-11aea602cd4a", "Smiling doctor with stethoscope"], ["1532938911079-1b06ac7ceec7", "Doctor holding a stethoscope"], ["1758691462651-611d730c5272", "Doctor at her desk"], ["1576091160550-2173dba999ef", "Laptop and stethoscope"], ["1622253692010-333f2da6031d", "Man in scrubs"], ["1758691462878-6edc3d3da1be", "Doctor with a patient"], ["1758691461990-03b49d969495", "Doctor writing a chart"], ["1624727828489-a1e03b79bba8", "Heart-shaped stethoscope"]],
  beauty: [["1634449571010-02389ed0f9b0", "Haircut by a stylist"], ["1781450090585-1a511b7066d9", "Modern hair salon"], ["1580618672591-eb180b1a973f", "Blow-drying hair"], ["1761718210089-ba3bb5ccb54f", "Facial treatment"], ["1633681926022-84c23e8cb2d6", "Salon with round mirrors"], ["1596462502278-27bfdc403348", "Makeup brush set"], ["1589710751893-f9a6770ad71b", "Eyelash extensions"], ["1570172619644-dfd03ed5d881", "Facial mask at a spa"]],
  fashion: [["1483985988355-763728e1935b", "Woman with shopping bags"], ["1558769132-cb1aea458c5e", "Top on a clothes horse"], ["1767968037382-8eb9c564339f", "Clothes rack in a boutique"], ["1529139574466-a303027c1d8b", "Woman with sunglasses outdoors"], ["1515886657613-9f3515b0c78f", "Woman in a yellow tracksuit"], ["1557777586-f6682739fcf3", "Fashion sketches"], ["1601762603339-fd61e28b698a", "Woman in a grey trench coat"], ["1775327278184-0afa3fb65eb1", "Puffy coat on the street"]],
  home: [["1618221195710-dd6b41faaea6", "White and brown living room"], ["1774199496664-a9690967be5a", "Living room with fireplace"], ["1758915753451-b478b4e6f920", "Minimalist living room"], ["1586023492125-27b2c045efd7", "Yellow padded chair"], ["1758565811572-22622d91c2e1", "Dining room with a view"], ["1774200981075-a728eaaa3824", "Living room and kitchen in wood"], ["1606744837616-56c9a5c6a6eb", "Green armchair"], ["1583847268964-b28dc8f51f92", "Living room with a large window"]],
  realestate: [["1570129477492-45c003edd2be", "Gray wooden house"], ["1781797221329-c3d083ab6d99", "Modern grey house with lawn"], ["1600596542815-ffad4c1539a9", "White modern house"], ["1761013320045-d29e4f10bcbc", "White farmhouse with porch"], ["1598228723793-52759bba239c", "House near green trees"], ["1580587771525-78b9dba3b914", "White and brown house"], ["1568605114967-8130f3a36994", "Brown and black wooden house"], ["1787094497609-5efe6029b950", "White house with black shutters"]],
  travel: [["1500835556837-99ac94a94552", "Airplane at golden hour"], ["1476514525535-07fb3b4ae5f1", "Boat on a mountain lake"], ["1516483638261-f4dbaf036963", "Manarola, Italy"], ["1469854523086-cc02fe5d8800", "Yellow van on the road"], ["1504150558240-0b4fd8946624", "Traveller in an airport"], ["1768639527374-5a0071b66fd7", "Signpost of destinations"], ["1787240663846-598e1033a919", "Hikers toward a mountain"], ["1768463851971-a813d5797341", "Boat with city skyline at sunset"]],
  hotel: [["1618773928121-c32242e63f39", "White bed linen and pillows"], ["1781572725438-ac8c41476752", "Bedroom with garden view"], ["1611892440504-42a792e24d32", "Hotel bedroom with garden"], ["1782890790046-2aefb0b503cb", "Hotel lobby"], ["1551882547-ff40c63fe5fa", "Pool with palm trees"], ["1765547090903-348b711f0eee", "Bedroom with wooden accents"], ["1621293954908-907159247fc8", "Designer hotel lobby"], ["1759328257280-28bdb3050be3", "Sunlight through curtains"]],
  outdoor: [["1504280390367-361c6d9f38f4", "Orange tent near trees"], ["1631635589499-afd87d52bf64", "Tent in the woods at sunset"], ["1576176539998-0237d1ac6a85", "Tents by the water"], ["1510312305653-8ed496efae75", "Tent on a mountain top"], ["1504851149312-7a075b496cc7", "By a bonfire in the woods"], ["1537905569824-f89f14cceb68", "Tent at night"], ["1532339142463-fd0a8979791a", "Inside a tent with a mountain view"], ["1475483768296-6163e08872a1", "Friends at a bonfire"]],
  cars: [["1580273916550-e323be2ae537", "Gray coupe on the road"], ["1765211003784-a82564cb8d3d", "Vintage car on a desert road"], ["1503376780353-7e6692767b70", "Black Porsche"], ["1542362567-b07e54358753", "Gray coupe parked"], ["1568605117036-5fe5e7bab0b7", "Silver coupe"], ["1494976388531-d1058494cdd8", "Mustang in a parking lot"], ["1771962033103-da4ef275b9c0", "Car on a dirt road"], ["1492144534655-ae79c964c9d7", "White car"]],
  pets: [["1530281700549-e82e7bf110d6", "Dog running on a beach"], ["1552053831-71594a27632d", "Labrador with a tulip"], ["1763718205007-fb085a276026", "Corgi in the grass"], ["1561037404-61cd46aa615b", "Black and white dog"], ["1534361960057-19889db9621e", "Puppy running on grass"], ["1543466835-00a7907e9de1", "Dog's face"], ["1541781774459-bb2af2f05b55", "Cat under a comforter"], ["1596492784531-6e6eb5ea9993", "Samoyed with confetti"]],
  kids: [["1606092195730-5d7b9af1efc5", "Children with a colorful parachute"], ["1502086223501-7ea6ecd79368", "Boys playing ball on grass"], ["1627764940620-90393d0e8c34", "Children holding hands in a park"], ["1614113036347-9f60df80730a", "Children with bubbles in a garden"], ["1655009316723-e4af5fe7afe1", "Children on scooters"], ["1541692641319-981cc79ee10a", "Stacking blocks"], ["1533222481259-ce20eda1e20b", "Girl running and laughing"], ["1440288736878-766bd5839edb", "Girl with bubbles"]],
  education: [["1580582932707-520aed937b7b", "Classroom with chalkboard"], ["1758270704262-ecc82b23dc37", "Professor lecturing"], ["1509062522246-3755977927d7", "Teacher presenting to students"], ["1503676260728-1c00da094a0b", "Apple on a stack of books"], ["1577896851231-70ef18881754", "Teacher with children"], ["1758270705067-0d7edee57af0", "Lecture hall"], ["1635424239131-32dc44986b56", "Classroom with windows"], ["1588072432836-e10032774350", "Boy writing on paper"]],
  books: [["1610116306796-6fea9f4fae38", "Pile of open books"], ["1457369804613-52c61a468e7d", "Open books"], ["1604866830893-c13cafa515d5", "Books on a wooden shelf"], ["1541963463532-d68292c34b19", "Reading with a mountain view"], ["1524995997946-a1c2e315a42f", "Bookshelf"], ["1495446815901-a7297e633e8d", "Books on a table"], ["1758726535099-5b7ff51bcc55", "Wall of colorful books"], ["1550399105-c4db5fb85c18", "Assorted books"]],
  music: [["1598488035139-bdbb2231ce04", "Recording studio with guitars"], ["1511379938547-c1f69419868d", "Guitars"], ["1531651008558-ed1740375b39", "Microphone and pop filter"], ["1514320291840-2e0a9bf2a9ae", "Music room"], ["1762952805560-130ccc74c3fa", "Mixing console"], ["1518972559570-7cc1309f3229", "Audio mixer"], ["1459749411175-04bf5292ceea", "Concert"], ["1493225457124-a3eb161ffa5f", "Man singing"]],
  events: [["1470229722913-7c0e2dbbafd3", "Stage light and audience"], ["1533174072545-7a4b6ad7a6c3", "Concert field"], ["1514525253161-7a46d19cd819", "Crowd at a stage"], ["1758550445758-165aeab5b26e", "Crowd under blue lights"], ["1563841930606-67e2bce48b78", "Crowd and stage"], ["1429962714451-bb934ecdc4ec", "Heart hands at a show"]],
  video: [["1485846234645-a62644f84728", "Clapboard on a roadside"], ["1574717024653-61fd2cf4d44d", "Video editing timeline"], ["1757845524683-611470b2d7ce", "Filmmaker's setup"], ["1625690303837-654c9666d2d0", "Filming on a tripod"], ["1768222935380-0a3a76fbb42e", "Video production studio"], ["1780642203579-e95141277cf4", "Editing timeline with waveforms"], ["1528109966604-5a6a4a964e8d", "Editing on a laptop"]],
  art: [["1605721911519-3dfeb3be25e7", "Abstract painting"], ["1578926375605-eaf7559b1458", "Painting of a boat on a river"], ["1579541814924-49fef17c5be5", "Painting of a castle"], ["1579783901586-d88db74b4fe4", "Still life with flowers"], ["1762969217496-32d784e7e557", "Wildflowers in a vase"], ["1782849324164-03fa3923f254", "White roses in a vase"]],
  gaming: [["1542751371-adc38448a05e", "Playing on a gaming chair"], ["1757444838044-d9dcb1bb3017", "Arcade machine with neon"], ["1511512578047-dfb367046420", "Arcade room"], ["1493711662062-fa541adb3fc8", "Two people playing a console"], ["1612287230202-1ff1d85d1bdf", "Controller in neon light"], ["1550745165-9bc0b252726f", "Vintage console"], ["1762219214808-154d74e0d761", "Gaming setup"], ["1616588589676-62b3bd4ff6d2", "Workspace with neon signs"]],
  sports: [["1461896836934-ffe607ba8211", "Man on a running track"], ["1612872087720-bb876e2e67d1", "Beach volleyball at sunset"], ["1762013315117-1c8005ad2b41", "Soccer match at night"], ["1545151414-8a948e1ea54f", "Tennis from above"], ["1565992441121-4367c2967103", "Skier jumping"], ["1579952363873-27f3bade9f55", "Soccer ball on grass"], ["1628779238951-be2c9f2a59f4", "Basketball hoop"], ["1530549387789-4c1017266635", "Butterfly stroke"]],
  team: [["1758691737138-7b9b1884b1db", "Team celebrating at a desk"], ["1606857521015-7f9fcf423740", "People at computers"], ["1522071820081-009f0129c71c", "Group with a laptop"], ["1758873268695-1b55590e507a", "Team around a screen"], ["1758691737124-05c5bffe46f0", "Team around a laptop"], ["1541746972996-4e0b0f43e02a", "Meeting"], ["1517048676732-d65bc937f952", "Meeting with pens"], ["1600880292089-90a7e086ee0c", "Team hands together"]],
  work: [["1496181133206-80ce9b88a853", "Laptop on a wooden table"], ["1773332598289-ed0444ad1d6f", "Laptop at breakfast"], ["1486312338219-ce68d2c6f44d", "Using a laptop"], ["1773332598413-a6d5279d1ae8", "Laptop at a wooden desk"], ["1515378791036-0648a3ef77b2", "Person using a laptop"], ["1499914485622-a88fac536970", "Working on a MacBook"], ["1484788984921-03950022c9ef", "Laptop and coffee mug"], ["1773332598414-44a45e364d85", "Desk with laptop and tablet"]],
  code: [["1461749280684-dccba630e2f6", "Code on a monitor"], ["1760548425298-22aa4b60fc16", "Lines of code"], ["1542831371-29b0f74f9713", "HTML code"], ["1515879218367-8466d910aaa4", "Screen of code"], ["1498050108023-c5249f4df085", "Code on a busy desk"], ["1759661990336-51bd4b951fea", "Code under neon light"], ["1614741118887-7a4ee193a5fa", "Monitor and laptop with code"], ["1763568258129-3e019ef91b75", "Laptop with code and a plant"]],
  data: [["1551288049-bebda4e38f71", "Analytics graphs on a laptop"], ["1460925895917-afdab827c52f", "Laptop on a glass table"], ["1526628953301-3e589a6a8b74", "Monitoring screen"], ["1504868584819-f8e8b4b6d7e3", "Laptop with charts"], ["1686061594225-3e92c0cd51b0", "Screen with data"], ["1748609160056-7b95f30041f0", "Financial data on a tablet"], ["1686061592689-312bbfb5c055", "Bar chart on a screen"], ["1516383274235-5f42d6c6426d", "Graph on a screen"]],
  money: [["1628348068343-c6a848d2b6dd", "Holding a tablet in a suit"], ["1579621970795-87facc2f976d", "Plant in a glass vase with coins"], ["1486406146926-c627a92ad1ab", "City high-rise buildings"], ["1767424412548-1a1ac7f4b9bc", "Trading charts on screens"], ["1454165804606-c3d57bc86b40", "Pencil near a laptop"], ["1764231467852-b609a742e082", "Signing a document"], ["1554224155-6726b3ff858f", "Paper, pen and calculator"], ["1783542784656-834b97b3954a", "Skyscrapers"]],
  crypto: [["1623227413711-25ee4388dae3", "Bitcoin on gold"], ["1640161704729-cbe966a08476", "Pile of bitcoins"], ["1634704784915-aacf363b021f", "Coin in front of a computer"], ["1605792657660-596af9009e82", "Bitcoin and Ethereum coins"], ["1590283603385-17ffb3a7f29f", "Bitcoin trading chart"], ["1621504450181-5d356f61d307", "Silver and gold coins"], ["1766218331975-ecc29597ce9f", "Charts at night"], ["1761850167081-473019536383", "Market data on a phone"]],
  shop: [["1771033834141-023d630b3965", "Modern retail store"], ["1441986300917-64674bd600d8", "Clothes store"], ["1441984904996-e0b6ba687e04", "Boutique with racks"], ["1757800946096-b3f14edd6809", "Cosmetics store"], ["1771856558087-80f35365c3bb", "Fresh flowers in a shop"], ["1759323321196-2813db509285", "Store with displays"], ["1578916171728-46686eac8d58", "Grocery aisle"], ["1472851294608-062f824d29cc", "Open sign"]],
  products: [["1633533452148-a9657d2c9a5f", "Coffee cups and coffee bags"], ["1778665654058-dcd700142738", "Pink box and cream tube"], ["1617825295690-28ae56c56135", "Green and pink boxes"], ["1767191519538-ca236bc9b583", "Floral-design boxes"], ["1648587456176-4969b0124b12", "Box and coffee cup"], ["1595246135406-803418233494", "Cardboard box on a table"], ["1769355104335-acef3aa4c9b6", "Packaging in a warehouse"], ["1633533446213-a438ff5f0629", "Packets of dog treats"]],
  gifts: [["1512909006721-3d6018887383", "Brown gift box"], ["1764385827352-78c20131fd47", "Gift box with ribbon and card"], ["1513201099705-a9746e1e201f", "Gift box with pink ribbon"], ["1764385827123-45525c44373c", "Golden gift box"], ["1707944145479-12755f0434d8", "Mint gift box with roses"], ["1549465220-1a8b9238cd48", "Wrapped gift box"], ["1513885535751-8b9238bd345a", "Gift boxes"], ["1608755728617-aefab37d2edd", "Gold and silver gift box"]],
  garden: [["1527451668186-d17acdb68207", "Flower field"], ["1783236307381-8057502b2383", "Garden with coneflowers"], ["1444392061186-9fc38f84f726", "Leaf close-up"], ["1778594006034-230d11763ebb", "Blooming garden"], ["1533792344354-ed5e8fc12494", "Plants in pots from above"], ["1594886551831-610f739902e9", "Red and yellow flowers"], ["1782468765600-97b61d323209", "Roses in a garden"], ["1581773340073-0d6c32f500a4", "Red flowers in a pot"]],
  tools: [["1645651964715-d200ce0939cc", "Tools on a table"], ["1581783898377-1c85bf937427", "Hammer and screwdriver"], ["1426927308491-6380b6a9936f", "Tools on a rack"], ["1676311396794-f14881e9daaa", "Variety of tools"], ["1567361808960-dec9cb578182", "Carpentry tools"], ["1606676539940-12768ce0e762", "Drill and hammer"], ["1518709414768-a88981a4515d", "Cordless drill"], ["1508873535684-277a3cbcc4e8", "Hand tools on a board"]],
  delivery: [["1617347454431-f49d7ff5c3b1", "Driver on a scooter at night"], ["1766040923580-16ad32fae8b4", "Pile of boxes"], ["1566576721346-d4a3b4eaeb55", "Handing over a box"], ["1543499459-d1460946bdc6", "Carrying boxes"], ["1580674285054-bed31e145f59", "Boxes in a van"], ["1768638687895-b5ee4a586c7f", "Yellow delivery truck"], ["1620455800201-7f00aeef12ed", "Loading a van"], ["1760786841098-06a0a1a5d661", "Delivery truck in the city"]],
  people: [["1763901326436-256ad090a6c9", "Friends at a picnic"], ["1569292567777-e5d61a759322", "Group photo"], ["1772724317077-a41e81c70cb3", "Friends on a rooftop"], ["1758272133803-1cbb513689ca", "Friends taking a selfie"], ["1761666520005-3ffcf13e74c8", "People sitting together"], ["1785835394980-8c395e26ebdb", "Dancing in a square"], ["1764006195843-e6f9a5781500", "People on a couch"]],
  tech: [["1644088379091-d574269d422f", "Lines and dots on blue"], ["1727434032773-af3cd98375ba", "Circuit board"], ["1689443111130-6e9c7dfd8f9e", "Purple geometric design"], ["1660165458059-57cfb6cc87e5", "Blue and purple prisms"], ["1655635643486-a17bc48771ff", "Blue and pink cubes"], ["1650473395434-8674d953ef2f", "Purple and orange shapes"], ["1550751827-4bd374c3f58b", "Teal LED panel"], ["1685388180103-9b01db9d8521", "Curved shape"]],
  portrait: [["1489278353717-f64c6ee8a4d2", "Smiling woman"], ["1494790108377-be9c29b29330", "Smiling woman"], ["1758691737646-79dbce8e25fb", "Man with glasses"], ["1611695434369-a8f5d76ceb7b", "Laughing person"], ["1562337404-3044c84ac061", "Smiling woman"], ["1758876204244-930299843f07", "Man with glasses and long hair"], ["1548382131-e0ebb1f0cdea", "Woman in a white top"], ["1758599543111-36ce5c34fceb", "Woman with glasses"], ["1757744705465-ea08b0ddc38a", "Young man in a blue sweater"], ["1568602471122-7832951cc4c5", "Man with glasses and a beard"], ["1570840934347-4dc56c98b8ef", "Smiling woman"], ["1567516364473-233c4b6fcfbe", "Smiling woman"]]
};

export const TOPICS = Object.keys(LIBRARY).filter((t) => t !== "portrait");

/** Words that point to a topic, in the idea, the app's words or the name of a kind of thing. First match wins per word. */
const WORDS = [
  ["bakery", /\b(bak(e|es|er|ers|ery|eries|ing)|cakes?|pastr(y|ies)|bread|cookies?|cupcakes?|desserts?|donuts?)\b/i],
  ["cafe", /\b(caf[eé]s?|coffee|baristas?|espresso|latte|tea\b)/i],
  ["restaurant", /\b(restaurants?|dining|diners?|dinners?|chefs?|menus?|tables? booking|bars?|pubs?|takeaway|reservations?)\b/i],
  ["food", /\b(food|meals?|recipes?|cook(ing)?|nutrition|diet|groceries|grocery|kitchen|salads?|vegan|calories)\b/i],
  ["sleep", /\b(sleep(ing)?|bedtime|insomnia|naps?|dreams?)\b/i],
  ["wellness", /\b(yoga|meditat\w*|mindful\w*|wellness|wellbeing|well-being|mental health|stress|breath\w*|calm|therap\w*)\b/i],
  ["fitness", /\b(fitness|gyms?|workouts?|exercis\w*|training|trainers?|running|runners?|lifting|strength|cardio|crossfit|pilates)\b/i],
  ["health", /\b(health|doctors?|clinics?|patients?|medical|medicine|hospitals?|nurses?|dentists?|care\b|symptoms?)\b/i],
  ["beauty", /\b(beauty|salons?|hair|barbers?|nails?|makeup|cosmetics?|skincare|spa\b|lashes)\b/i],
  ["fashion", /\b(fashion|cloth(es|ing)|outfits?|apparel|wardrobe|dress(es)?|shoes|sneakers|style|stylists?|boutiques?)\b/i],
  ["realestate", /\b(real estate|propert(y|ies)|houses?|apartments?|rentals?|landlords?|tenants?|homes? for sale|listings? of homes)\b/i],
  ["home", /\b(interior|furniture|decor|living room|renovat\w*|home design|sofa|rooms?)\b/i],
  ["hotel", /\b(hotels?|hostels?|stays?|airbnb|accommodation|guesthouses?|resorts?|vacation rentals?)\b/i],
  ["outdoor", /\b(camping|campers?|tents?|hik(e|es|ing)|trails?|outdoors?|gear|climb\w*|kayak\w*|fishing)\b/i],
  ["travel", /\b(travel\w*|trips?|tours?|tourists?|flights?|destinations?|holidays?|vacations?|itinerar\w*|journeys?)\b/i],
  ["cars", /\b(cars?|vehicles?|drivers?|driving|auto(motive)?|garages?|mechanics?|parking|rides?|taxis?|ev\b)\b/i],
  ["pets", /\b(pets?|dogs?|cats?|puppies|puppy|kittens?|vets?|veterinar\w*|grooming|animals?)\b/i],
  ["kids", /\b(kids?|child(ren)?|babies|baby|parents?|parenting|toddlers?|nanny|babysit\w*|daycare|family|families)\b/i],
  ["education", /\b(school|students?|teachers?|tutors?|tutoring|classes|classroom|lessons?|courses?|learn\w*|exams?|homework|universit\w*|educat\w*)\b/i],
  ["books", /\b(books?|reading|readers?|novels?|libraries|library|authors?|writers?|newsletters?|articles?|blogs?|stories|journal\w*|magazines?)\b/i],
  ["music", /\b(music\w*|songs?|albums?|bands?|artists?|singers?|vocals?|beats?|producers?|playlists?|podcasts?|audio|sound)\b/i],
  ["events", /\b(events?|concerts?|festivals?|tickets?|parties|party|weddings?|meetups?|conferences?|venues?|shows?)\b/i],
  ["video", /\b(videos?|films?|movies?|cinema|youtube|streaming|editing|creators?|avatars?|animation)\b/i],
  ["art", /\b(art|artists?|paint\w*|galler(y|ies)|draw\w*|illustrat\w*|design(ers)?|crafts?|handmade|photograph\w*|prints?)\b/i],
  ["gaming", /\b(gam(e|es|ing|ers?)|esports?|quests?|xp\b|levels?|players?|leaderboards?|arcade|consoles?)\b/i],
  ["sports", /\b(sports?|soccer|football|tennis|basketball|golf|swim\w*|leagues?|matches|athletes?|coach(es|ing)?|teams? sport)\b/i],
  ["crypto", /\b(crypto\w*|bitcoin|blockchain|web3|nfts?|tokens?|wallets?|defi|ethereum)\b/i],
  ["money", /\b(financ\w*|money|budget\w*|invest\w*|bank\w*|payments?|invoices?|accounting|expenses?|taxes|tax\b|loans?|insurance|savings?|stocks?|trading)\b/i],
  ["gifts", /\b(gifts?|gift cards?|vouchers?|presents?|coupons?|rewards?)\b/i],
  ["garden", /\b(garden\w*|plants?|flowers?|florists?|farms?|farming|seeds?|trees|landscap\w*)\b/i],
  ["tools", /\b(repairs?|handyman|plumb\w*|electrician|construction|contractors?|hand tools|power tools|diy|cleaning|cleaners?|maintenance|movers?|moving)\b/i],
  ["delivery", /\b(deliver\w*|shipping|shipments?|couriers?|logistics|parcels?|packages?|warehouses?|fleet|dispatch|orders? tracking)\b/i],
  ["products", /\b(products?|brands?|branded|white.label|packaging|manufactur\w*|suppliers?|wholesale|inventory|stock|samples?|merch\w*)\b/i],
  ["shop", /\b(shops?|stores?|retail|e-?commerce|sell\w*|buy\w*|marketplace|catalog|checkout|cart)\b/i],
  ["code", /\b(code|coding|developers?|devs?|programm\w*|api|apis|software|github|scrap\w*|sdk|deploy\w*)\b/i],
  ["data", /\b(data|analytics|dashboards?|metrics|reports?|insights?|tracking|kpis?|charts?|statistics|heatmaps?|monitor\w*|behaviou?rs?)\b/i],
  ["team", /\b(teams?|colleagues|employees?|staff|hr\b|hiring|recruit\w*|candidates?|jobs?|sales|crm|leads?|clients?|agency|agencies|meetings?)\b/i],
  ["work", /\b(work\w*|office|productiv\w*|tasks?|projects?|emails?|mailboxes?|freelanc\w*|startups?|founders?|business(es)?|saas)\b/i],
  ["people", /\b(community|communities|social|friends?|members?|network\w*|groups?|neighbou?rs?|volunteers?|forums?|dating|feedback|votes?|comments?)\b/i],
  ["tech", /\b(ai\b|artificial intelligence|llms?|machine learning|bots?|automat\w*|models?|memory|tech\w*|cloud|cyber\w*|security)\b/i],
];

/** When nothing in the words fits: the topic of the template. */
const BY_BASE = {
  "base.marketplace": "shop", "base.team": "team", "base.community": "people", "base.ai": "tech", "base.program": "wellness",
  "base.publication": "books", "base.data": "data", "base.personal": "work", "base.automation": "work", "base.devtool": "code", "base.widget": "shop",
};

/** The topics of a text, best first. @param {string} text */
export function topicsOf(text) {
  const s = String(text || "");
  const score = new Map();
  WORDS.forEach(([t, re], i) => {
    const g = new RegExp(re.source, "gi");
    const n = (s.match(g) || []).length;
    if (n) score.set(t, (score.get(t) || 0) + n * 10 - i * 0.01); // earlier rules are more specific: they win ties
  });
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}

/** The demo's own topics: from the idea, the app's name and its kinds of things. @param {any} demo */
export function demoTopics(demo) {
  if (!demo || !demo.blueprint) return [];
  if (demo._topics) return demo._topics;
  const bp = demo.blueprint;
  const text = [demo.idea, bp.names && bp.names.app, ...(bp.entities || []).map((e) => `${e.name} ${e.plural || ""}`), bp.brand && bp.brand.headline, bp.brand && bp.brand.subline].filter(Boolean).join(" . ");
  const list = topicsOf(text);
  const base = BY_BASE[bp.base];
  const out = [...list, ...(base && !list.includes(base) ? [base] : [])];
  try { Object.defineProperty(demo, "_topics", { value: out, enumerable: false, configurable: true }); } catch { /* frozen */ }
  return out;
}

/** Which topic a picture uses: a portrait; the kind of thing's own words; else the demo's first topic. */
export function topicFor(demo, word) {
  if (word === "portrait") return "portrait";
  const own = topicsOf(word || "")[0];
  if (own && LIBRARY[own]) return own;
  const t = demoTopics(demo)[0];
  return t && LIBRARY[t] ? t : "work";
}

/** Topics that are ideas, not things: an abstract drawing instead of a photo. */
export const ABSTRACT_TOPICS = new Set(["people", "team", "work", "data", "money", "crypto", "code", "tech"]);
/** The shape of the abstract drawing for a topic. */
export const MOTIF = { people: "links", team: "links", data: "bars", money: "rings", crypto: "rings", code: "grid", tech: "waves", work: "blocks" };
const MOTIFS = ["links", "bars", "rings", "grid", "waves", "blocks"];
/** The abstract drawing for a place: by topic, else one picked from the place's name. */
export const motifFor = (topic, k) => MOTIF[topic] || MOTIFS[hash(k) % MOTIFS.length];

const hash = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/** The library picture for one place in the demo (the same place always gets the same picture). */
export function pickFor(demo, k, word, n = 0, hidden = new Set()) {
  const topic = topicFor(demo, word);
  const list = LIBRARY[topic].filter(([id]) => !hidden.has(id));
  const all = list.length ? list : LIBRARY[topic];
  // 30.12: no repeats on a page: the hero has the first photo, the records the next ones in their order
  const at = k === "hero" ? 0 : String(k).startsWith("rec.") ? 1 + n : n + (hash(k) % 5);
  const [id, alt] = all[at % all.length];
  return { id, alt, topic, abstract: word !== "portrait" && ABSTRACT_TOPICS.has(topic), motif: motifFor(topic, k) };
}

export const SIZES = [480, 1400];
const STORE = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
export const BUCKET = "lab-images";
/** Our copy (after the import) and Unsplash's own server (before it). */
export const ourUrl = (id, w) => (STORE ? `${STORE}/storage/v1/object/public/${BUCKET}/${id}-${w}.jpg` : "");
export const unsplashUrl = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
export const srcSetOf = (id, from) => SIZES.map((w) => `${from(id, w)} ${w}w`).join(", ");

/** Photos the owner hid on /lab/images (a small file next to the photos), read once per page. */
let hiddenP = null;
export function loadHidden() {
  if (!hiddenP) {
    hiddenP = !STORE || typeof fetch === "undefined" ? Promise.resolve(new Set())
      : fetch(`${STORE}/storage/v1/object/public/${BUCKET}/hidden.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).then((a) => new Set(Array.isArray(a) ? a : [])).catch(() => new Set());
  }
  return hiddenP;
}
