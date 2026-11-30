# VoiceFirst starter viva bank. Same questions for every student, revealed one at a time; later questions never depend on the student's own answer.
# q = (text, bloom, seconds, [key points]); image = brief for the teacher to attach (photo of the NCERT figure or an open-licence diagram).
V = []
def chain(id, grade, subject, chapter, title, type, qs, misconceptions, image=None):
    V.append(dict(id=id, grade=grade, subject=subject, chapter=chapter, title=title, type=type, image=image,
                  misconceptions=misconceptions,
                  questions=[dict(order=i+1, text=q[0], bloom=q[1], time_sec=q[2], key_points=q[3]) for i,q in enumerate(qs)]))
R,U,Ap,An,Ev,Cr="Remember","Understand","Apply","Analyse","Evaluate","Create"
S="Science"; M="Maths"; SS="Social Science"; E="English"

chain("SCI7-09-A",7,S,"Life Processes in Animals","Journey of a slice of bread","Describe image or diagram",[
 ("Look at the diagram of the human digestive system. Name the parts that food passes through, in order, from the mouth to the end.",R,60,
  ["Mouth, food pipe (oesophagus), stomach, small intestine, large intestine, rectum, anus","Liver and pancreas add juices but food does not pass through them"]),
 ("You eat a slice of bread. Explain what happens to it in your mouth and in your stomach.",U,90,
  ["Teeth chew it into small pieces; tongue mixes it with saliva","Saliva starts breaking starch into sugar, which is why bread tastes sweet if chewed long","Stomach churns food with acid and digestive juices; protein digestion begins"]),
 ("What is the work of the small intestine? Why do you think it is so long?",U,90,
  ["Completes digestion using juices from the liver (bile), pancreas and intestine wall","Absorbs digested food into the blood","Its great length and finger-like villi give a large surface for absorption"]),
 ("What does the large intestine do? What might happen to a person if it did not work properly?",An,90,
  ["Absorbs water and some salts from undigested food","Forms and stores solid waste until it leaves the body","Problems: loose motions and loss of water (dehydration), or constipation"]),
 ("A friend says, 'If I swallow food without chewing, my stomach will do all the work anyway.' Do you agree? Explain using what you have learned.",Ev,90,
  ["Disagree: chewing breaks food into small pieces so juices act faster","Starch digestion starts in the mouth with saliva","Unchewed food is harder to digest and can cause discomfort or indigestion"])],
 ["Food passes through the liver","Digestion happens only in the stomach","The small intestine is called small because it is short (it is narrow but the longest part)","The large intestine digests most food"],
 image="Labelled diagram of the human digestive system (NCERT Grade 7 Curiosity, Life Processes in Animals)")

chain("SCI7-09-B",7,S,"Life Processes in Animals","How we breathe","Explain concept",[
 ("What is the difference between breathing and respiration?",U,60,["Breathing: taking air in and out of the lungs","Respiration: using oxygen in cells to release energy from food"]),
 ("Explain what happens to your chest and diaphragm when you breathe in and breathe out.",U,90,["Breathing in: ribs move up and out, diaphragm moves down, chest space increases, air rushes in","Breathing out: the reverse; air is pushed out"]),
 ("After running a race, you breathe faster. Why does your body do this?",An,90,["Muscles need more energy, so more oxygen","Faster breathing supplies oxygen and removes extra carbon dioxide"])],
 ["Breathing and respiration are the same","We breathe out only carbon dioxide"])

chain("SCI7-03-A",7,S,"Electricity: Circuits and their Components","Why won't the torch glow?","Describe image or diagram",[
 ("Look at the circuit diagram. Name each component and say what its symbol stands for.",R,60,["Cell or battery, switch, bulb, connecting wires","Long and short lines show the cell's positive and negative ends"]),
 ("The switch in the diagram is open. Explain why the bulb does not glow.",U,60,["The circuit is incomplete (open)","Current flows only through a closed path from one end of the cell to the other"]),
 ("If one wire is replaced by a plastic ruler, will the bulb glow? Why?",Ap,60,["No: plastic is an insulator","Metals like copper are conductors and let current flow"]),
 ("Your torch suddenly stops working. What would you check, in what order, and why?",Ev,90,["Cells: dead or inserted the wrong way","Bulb: filament broken (fused)","Switch or loose contacts that break the circuit"])],
 ["The bulb uses up the current","One wire from the cell is enough","Any material lets current flow"],
 image="Circuit diagram with a cell, an open switch, a bulb and wires (NCERT Grade 7 Curiosity, Electricity chapter)")

chain("SCI7-10-A",7,S,"Life Processes in Plants","How a leaf makes food","Describe image or diagram",[
 ("Using the diagram, name what a plant needs to make its own food.",R,60,["Sunlight, water, carbon dioxide","Chlorophyll (green pigment) in leaves"]),
 ("Explain how water from the soil reaches the leaves.",U,90,["Roots absorb water and minerals","Xylem tubes carry water up the stem","Loss of water from leaves (transpiration) helps pull water up"]),
 ("A potted plant is kept in a dark cupboard for a week. Why does it become pale and weak?",An,90,["No sunlight, so no photosynthesis","Stored food gets used up; the plant cannot make more"]),
 ("Someone says, 'Plants get their food from the soil.' Do you agree? Explain.",Ev,90,["Disagree: soil gives water and minerals","Food (sugar and starch) is made in the leaves by photosynthesis"])],
 ["Plants eat soil","Plants do not respire","Only sunlight is needed to make food"],
 image="Diagram of a leaf with sunlight, carbon dioxide entering and oxygen leaving (NCERT Grade 7 Curiosity, Life Processes in Plants)")

chain("SCI7-05-A",7,S,"Changes Around Us: Physical and Chemical","Rusting gates","Analyse situation",[
 ("What is the difference between a physical change and a chemical change?",U,60,["Physical: no new substance forms; often reversible","Chemical: a new substance forms; signs include gas, colour change, heat or light"]),
 ("Is melting ice a physical or a chemical change? What about burning paper? Explain both.",Ap,90,["Melting ice: physical, water can freeze back","Burning paper: chemical, ash and gases are new substances"]),
 ("Why does an iron gate rust faster in Mumbai than in Jaipur?",An,90,["Rusting needs both oxygen and water (moisture)","Mumbai is humid and near the sea; salty air speeds up rusting"]),
 ("Suggest two ways to protect a bicycle from rusting and explain why each works.",Cr,90,["Paint, oil or grease it","Galvanise (zinc coating)","Each keeps air and moisture away from the iron"])],
 ["Every irreversible change is chemical","Rust is just dirt on iron"])

chain("SCI7-02-A",7,S,"Exploring Substances: Acidic, Basic, and Neutral","Kitchen chemistry","Explain concept",[
 ("What are acidic, basic and neutral substances? Give one example of each from your kitchen.",R,60,["Acidic: lemon juice, vinegar, curd","Basic: baking soda, soap solution","Neutral: pure water, sugar solution"]),
 ("How can you find out whether a liquid is acidic or basic without tasting it?",U,90,["Use an indicator: litmus, turmeric or china rose","Example: blue litmus turns red in acid; turmeric turns red in a base"]),
 ("Why is a person with acidity given an antacid?",Ap,60,["Extra acid in the stomach","An antacid is a mild base that neutralises the acid"]),
 ("An ant bites you. What would you put on the bite and why?",Ap,60,["Ant bite injects an acid (formic acid)","A base like baking soda paste neutralises it"])],
 ["All acids are dangerous","Tasting is a safe way to test"])

chain("SCI7-12-A",7,S,"Earth, Moon, and the Sun","The changing Moon","Describe image or diagram",[
 ("Why do we have day and night?",U,60,["Earth rotates on its axis about once every 24 hours","The half facing the Sun has day; the other half has night"]),
 ("Using the diagram, explain why the Moon seems to change its shape during a month.",U,90,["The Moon does not make its own light; it reflects sunlight","As it goes around the Earth we see different parts of its lit half","One cycle takes about a month (about 29.5 days)"]),
 ("What is a solar eclipse? Why doesn't one happen every month?",An,90,["The Moon comes between the Sun and the Earth and its shadow falls on Earth","The Moon's path is slightly tilted, so the three line up only sometimes"])],
 ["The Moon's phases are caused by the Earth's shadow","The Moon gives out its own light"],
 image="Diagram of the Moon's positions around the Earth with the Sun on one side (NCERT Grade 7 Curiosity, Earth, Moon, and the Sun)")

chain("SCI6-03-A",6,S,"Mindful Eating: A Path to a Healthy Body","The balanced tiffin","Analyse situation",[
 ("Name the main nutrients in our food and one food rich in each.",R,60,["Carbohydrates (rice, roti), proteins (dal, eggs), fats (ghee, nuts)","Vitamins and minerals (fruits, vegetables), plus roughage and water"]),
 ("A school lunch has only rice and potato curry. What is missing for a balanced meal?",An,90,["Mostly carbohydrates","Missing protein (dal, paneer, egg), vitamins and minerals (vegetables, fruit) and roughage"]),
 ("Why might a child who eats mostly chips and soft drinks feel tired and fall ill often?",An,90,["Too much fat, salt and sugar","Too little protein, vitamins and minerals; can lead to deficiency diseases"]),
 ("Plan a balanced tiffin for one day using foods available at home, and explain your choices.",Cr,90,["Includes each nutrient group","Gives a reason for each item"])],
 ["Fat is always bad","Eating more food always means eating healthy"])

chain("SCI6-08-A",6,S,"A Journey through States of Water","From the pond to the rain","Describe image or diagram",[
 ("Name the three states of water and give one example of each.",R,60,["Solid: ice","Liquid: water","Gas: water vapour"]),
 ("Using the water cycle diagram, explain how water from a pond can fall as rain somewhere else.",U,90,["Sun heats water; it evaporates into vapour","Vapour rises, cools and condenses into clouds","Winds move clouds; water falls as rain (precipitation)"]),
 ("Why do wet clothes dry faster on a sunny, windy day?",Ap,60,["Heat speeds up evaporation","Wind carries away the moist air"]),
 ("Water droplets appear outside a glass of cold water. Where do they come from?",An,60,["Water vapour in the air touches the cold glass","It cools and condenses into droplets; the glass is not leaking"])],
 ["Droplets leak through the glass","Clouds are smoke or steam from factories"],
 image="Water cycle diagram showing evaporation, condensation and rain (NCERT Grade 6 Curiosity, A Journey through States of Water)")

chain("SCI6-09-A",6,S,"Methods of Separation in Everyday Life","Clean water at a camp","Analyse situation",[
 ("Name four methods we use to separate substances at home or on farms.",R,60,["Handpicking, sieving, winnowing, threshing, sedimentation, decantation, filtration, evaporation (any four)"]),
 ("Explain how you would get salt back from a mixture of sand and salt.",Ap,90,["Add water so salt dissolves","Filter out the sand","Evaporate the water to get the salt"]),
 ("Why does a tea strainer remove tea leaves but not sugar?",U,60,["Tea leaves are solid pieces larger than the holes","Sugar is dissolved in the tea"]),
 ("On a school camp you only have muddy river water. How would you make it safer to drink, step by step?",Cr,90,["Let it settle (sedimentation), pour off (decantation)","Filter through cloth","Boil to kill germs"])],
 ["Filtering makes water safe to drink","Dissolved substances can be filtered out"])

chain("SCI8-03-A",8,S,"Health: The Ultimate Treasure","Dengue in our school","Analyse situation",[
 ("What is the difference between a communicable and a non-communicable disease? Give one example of each.",U,60,["Communicable: spreads from person to person or by carriers (cold, dengue, TB)","Non-communicable: does not spread (diabetes, heart disease)"]),
 ("Explain how dengue spreads.",U,90,["Spread by the bite of an infected Aedes mosquito","Mosquitoes breed in stagnant clean water (coolers, pots, tyres)"]),
 ("How does a vaccine protect us from a disease?",U,90,["Trains the body's immune system","Body makes antibodies, so it fights the real germ faster later"]),
 ("Many students in your school have dengue. Suggest three actions the school should take and explain each.",Cr,90,["Remove stagnant water","Use nets, repellents and full sleeves","Spread awareness; see a doctor early for fever"])],
 ["Dengue spreads by touching a sick person","Antibiotics cure all diseases"])

chain("SCI8-02-A",8,S,"The Invisible Living World: Beyond Our Naked Eye","Friends and foes we can't see","Defend opinion",[
 ("What are microorganisms? Name three groups.",R,60,["Living things too small to see without a microscope","Bacteria, fungi, protozoa, algae; viruses are also studied"]),
 ("How does milk turn into curd?",U,60,["A little curd adds bacteria (Lactobacillus)","They multiply and change milk into curd"]),
 ("Why does bread kept outside for a few days grow mould, but bread kept in a fridge lasts longer?",An,90,["Mould is a fungus that grows in warmth and moisture","Cold slows the growth of microorganisms"]),
 ("Someone says, 'All microbes are harmful.' Do you agree? Give reasons from both sides.",Ev,90,["Harmful: cause diseases, spoil food","Useful: curd, bread, medicines like antibiotics, decomposing waste, fixing nitrogen"])],
 ["All microbes cause disease","Viruses are bacteria"])

chain("SCI8-10-A",8,S,"Light: Mirrors and Lenses","Bending and bouncing light","Describe image or diagram",[
 ("What is the difference between a mirror and a lens?",U,60,["A mirror reflects light (bounces it back)","A lens refracts light (bends it as it passes through)"]),
 ("Using the diagram, explain why a convex lens held in sunlight can burn a piece of paper.",U,90,["A convex lens bends parallel sunlight rays to meet at one point (the focus)","Light and heat are concentrated there"]),
 ("Why do vehicles use convex mirrors as side mirrors?",Ap,60,["They show a wider area behind","Images are upright and smaller, so more traffic fits in view"])],
 ["A lens reflects light","Convex mirrors make things look bigger"],
 image="Ray diagram of parallel rays passing through a convex lens and meeting at the focus (NCERT Grade 8 Curiosity, Light: Mirrors and Lenses)")

chain("SCI8-06-A",8,S,"Pressure, Winds, Storms and Cyclones","When a cyclone is coming","Analyse situation",[
 ("What is pressure? How does it depend on area?",U,60,["Force acting on a unit area","Same force on a smaller area gives more pressure"]),
 ("Why do school bags have wide straps?",Ap,60,["Wide straps spread the weight over a larger area","Less pressure on the shoulders"]),
 ("Explain how a cyclone forms over the sea.",U,90,["Warm sea heats moist air; it rises, creating low pressure","Surrounding air rushes in and starts spinning","Released heat keeps the cycle going and winds grow stronger"]),
 ("A cyclone warning is issued for your coastal town. What should your family do, and why?",Ap,90,["Follow official warnings; move to a shelter if told","Keep drinking water, food, torch and medicines ready","Stay indoors away from the sea; secure loose objects"])],
 ["Wind blows from low pressure to high pressure","Pressure depends only on force"])

chain("MAT6-06-A",6,M,"Perimeter and Area","Fencing the school garden","Describe image or diagram",[
 ("What is the difference between perimeter and area?",U,60,["Perimeter: distance around the boundary (metres)","Area: space covered inside (square metres)"]),
 ("The school garden is a rectangle 8 m long and 5 m wide. Do you need its perimeter or its area to buy fencing? Find it and explain.",Ap,90,["Fencing goes around, so perimeter","2 x (8 + 5) = 26 m"]),
 ("Can two shapes have the same area but different perimeters? Give an example.",An,90,["Yes","Example: 4 m x 4 m (area 16, perimeter 16) and 8 m x 2 m (area 16, perimeter 20)"]),
 ("A farmer has 20 m of fencing. Which rectangle should she make to enclose the most land? Explain your thinking.",Ev,120,["Tries different lengths and widths that add up to 10","A 5 m x 5 m square gives the largest area, 25 square metres"])],
 ["Bigger perimeter always means bigger area","Area and perimeter use the same units"],
 image="Drawing of a rectangular school garden marked 8 m by 5 m")

chain("MAT6-07-A",6,M,"Fractions","Sharing rotis fairly","Explain concept",[
 ("What does the fraction 3/4 mean? Explain using a roti.",U,60,["Roti cut into 4 equal parts","3 of those parts are taken"]),
 ("Which is bigger, 2/3 or 3/5? How did you decide?",Ap,90,["Compare with a common denominator: 10/15 and 9/15","2/3 is bigger"]),
 ("Ravi ate 1/2 of a pizza and Sita ate 1/3 of another pizza. Ravi says he ate more. When would he be wrong?",Ev,90,["Only true if both pizzas are the same size","If Sita's pizza is much bigger, 1/3 of it can be more"])],
 ["A bigger denominator means a bigger fraction","Parts don't need to be equal"])

chain("MAT6-10-A",6,M,"The Other Side of Zero","Floors below the ground","Explain concept",[
 ("What are negative numbers? Give two examples from real life.",U,60,["Numbers less than zero","Temperatures below zero, floors below ground level, money owed"]),
 ("A lift goes from floor -2 (basement) to floor 5. How many floors does it travel? Explain how you worked it out.",Ap,90,["From -2 to 0 is 2 floors, 0 to 5 is 5 floors","Total 7 floors"]),
 ("Why is -5 smaller than -2, even though 5 is bigger than 2?",An,90,["On a number line, -5 is further left of zero","Being 5 floors underground is lower than 2 floors underground"])],
 ["-5 is bigger than -2","Zero is not a number"])

chain("MAT7-P2-03-A",7,M,"Finding Common Ground","Buses and ribbons","Analyse situation",[
 ("What is a common factor and what is a common multiple? Give an example of each.",U,60,["Common factor divides both numbers (3 for 12 and 18)","Common multiple is divisible by both (36 for 12 and 18)"]),
 ("Two buses leave the stop together. One comes every 12 minutes, the other every 18 minutes. When will they next leave together? Explain.",Ap,90,["Need the lowest common multiple","LCM of 12 and 18 is 36, so after 36 minutes"]),
 ("You have ribbons 24 cm and 36 cm long and want to cut both into equal pieces as long as possible. How long should each piece be? Why do you use HCF here and not LCM?",An,120,["HCF of 24 and 36 is 12, so 12 cm pieces","Pieces must divide both lengths, so a common factor; largest means highest"])],
 ["HCF and LCM can be used interchangeably","The LCM is always the product of the numbers"])

chain("MAT8-P2-02-A",8,M,"The Baudhayana-Pythagoras Theorem","The ladder and the wall","Describe image or diagram",[
 ("State the Baudhayana-Pythagoras theorem in your own words, using the diagram.",R,60,["In a right-angled triangle, the square on the longest side (hypotenuse) equals the sum of the squares on the other two sides"]),
 ("A 5 m ladder leans against a wall. Its foot is 3 m from the wall. How high up the wall does it reach? Explain each step.",Ap,90,["5 x 5 = 3 x 3 + h x h, so h x h = 16","h = 4 m"]),
 ("A carpenter has only a measuring tape. How can she check that a corner of a table is a right angle?",Cr,90,["Mark 3 units along one side and 4 along the other","If the distance between the marks is 5, the corner is a right angle"])],
 ["It works for every triangle","Add the sides, not their squares"],
 image="Right-angled triangle with squares drawn on each side")

chain("MAT8-P1-07-A",8,M,"Proportional Reasoning-1","The better deal","Analyse situation",[
 ("What is a ratio? Give an example from cooking.",U,60,["A comparison of two quantities by division","2 cups rice to 3 cups water is 2:3"]),
 ("A recipe for 4 people needs 2 cups of rice. How much is needed for 10 people? Explain.",Ap,90,["Half a cup per person","10 people need 5 cups"]),
 ("Pack A is 500 g for Rs 60. Pack B is 750 g for Rs 85. Which is the better deal and why?",Ev,120,["Compare price per 100 g: A Rs 12, B about Rs 11.3","B is cheaper per gram; also consider whether you will use it all"])],
 ["The bigger pack is always cheaper","Ratios can be compared by adding"])

chain("SST7-P1-03-A",7,SS,"Climates of India","Why Kerala is wetter than Rajasthan","Explain concept",[
 ("What is the difference between weather and climate?",U,60,["Weather: conditions on a day or a few days","Climate: average pattern over many years"]),
 ("Why does Kerala get much more rain than western Rajasthan?",An,90,["Monsoon winds from the sea reach Kerala first","Western Ghats force the moist air up so it rains","Rajasthan is far from the sea and the winds are dry by then"]),
 ("How should a house in a hot, dry place be different from a house in a very rainy place? Explain why.",Ap,90,["Hot and dry: thick walls, small windows, courtyards, light colours","Rainy: sloping roofs, raised floors, good drainage"])],
 ["Weather and climate mean the same","Rain depends only on temperature"])

chain("SST7-P1-10-A",7,SS,"The Constitution of India: An Introduction","A constitution for our class","Defend opinion",[
 ("What is a constitution, and why does a country need one?",U,60,["The basic set of rules for how a country is governed","Sets up the government, limits its power and protects people's rights"]),
 ("Name one Fundamental Right and explain why it matters to a student like you.",Ap,90,["Example: Right to Education, Right to Equality, Freedom of Speech","Clear link to a student's life"]),
 ("Should your class write its own 'constitution'? Suggest three rules and defend why each is fair.",Ev,120,["Takes a clear position","Rules are fair to all and give reasons","Mentions how rules would be agreed or changed"])],
 ["The Constitution is only for lawyers","Rights come without any duties"])

chain("SST7-P1-11-A",7,SS,"From Barter to Money","From barter to UPI","Analyse situation",[
 ("What is barter? Give an example.",R,60,["Exchanging goods or services directly without money","Example: rice for cloth"]),
 ("What problems did people face with barter?",U,90,["Both people must want what the other has (double coincidence of wants)","Hard to divide goods or compare value; hard to store wealth"]),
 ("How has UPI changed buying at a local shop? Give one benefit and one risk.",Ev,90,["Benefit: quick, no need for change or cash","Risk: fraud, scams, network problems, overspending"])],
 ["Money has value only because it is made of metal"])

chain("SST6-11-A",6,SS,"Grassroots Democracy - Part 2: Local Government in Rural Areas","The broken handpump","Analyse situation",[
 ("What is a gram panchayat and who chooses its members?",R,60,["Local government for a village or group of villages","Members and the sarpanch are elected by adults in the gram sabha"]),
 ("The handpump in your village has been broken for a month. Who would you approach, and what steps would you take?",Ap,90,["Ward member or sarpanch; raise it at the gram sabha","Write a request; follow up"]),
 ("Should students elect their class monitor instead of the teacher choosing? Defend your view.",Ev,90,["Clear position","Reasons such as fairness, accountability, or experience; considers the other side"])],
 ["Only the central government solves local problems"])

chain("SST6-01-A",6,SS,"Locating Places on the Earth","Lines that help ships find their way","Describe image or diagram",[
 ("Using the globe diagram, what are latitudes and longitudes?",R,60,["Imaginary lines on the globe","Latitudes run east-west (parallel to the equator); longitudes run north-south between the poles"]),
 ("How do latitude and longitude help a ship know exactly where it is?",U,90,["Where a latitude and a longitude cross is a unique point","Coordinates give the exact location"]),
 ("Why is it hotter near the equator than near the poles?",An,90,["Sun's rays fall more directly near the equator","At the poles the rays are slanted and spread over a larger area"])],
 ["Latitudes and longitudes are real lines","Places near the poles are closer to the Sun"],
 image="Globe showing the equator, a few lines of latitude and longitude, and the prime meridian")

chain("ENG6-02-A",6,E,"The Raven and the Fox","The clever fox","Retell story",[
 ("Retell the story of the raven and the fox in your own words.",U,90,["Raven has food; fox wants it","Fox flatters the raven to sing","Raven opens its beak, drops the food, fox takes it"]),
 ("What trick did the fox use, and why did it work?",An,90,["Flattery: praised the raven's voice","Raven was proud and wanted praise"]),
 ("What lesson does the story teach? Describe a time when someone praised you or someone else to get something.",Ap,90,["Beware of flattery; think before acting on praise","Gives a real-life example"])],
 ["The lesson is about sharing"])

chain("ENG7-XX-A",7,E,"Three Days to See","If you had three days","Defend opinion",[
 ("Who wrote 'Three Days to See', and what is the main idea?",R,60,["Helen Keller, who could not see or hear","We should value our senses and not take sight for granted"]),
 ("What did the writer most want to see, and why?",U,90,["People she loves, nature, the wonders of the world (as described in the text)","Reasons connected to her life"]),
 ("If you had only three days of sight, what would you choose to see and why?",Cr,120,["Clear choices with reasons","Connects to the writer's message"])],
 ["The writer was born unable to see the world at all"])

chain("ENG8-XX-A",8,E,"The Cherry Tree","Growing with the cherry tree","Retell story",[
 ("Retell the story of 'The Cherry Tree' in your own words.",U,90,["A boy plants a cherry seed","The small tree faces dangers but survives","It grows and gives him joy and pride"]),
 ("What does the story show about patience and care?",An,90,["Growth takes time","Care and protection help something survive hard times"]),
 ("Should every student plant and care for a tree? Defend your opinion.",Ev,90,["Clear position with reasons","Considers practical problems such as space and time"])],
 ["The tree grows quickly without care"])
