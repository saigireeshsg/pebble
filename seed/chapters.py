# NCERT Grade 6-8 chapter catalogue (new NCF textbooks). Titles from web search, cross-checked across 2+ sites.
# key_terms are curated by the VoiceFirst team from the chapter topic (not copied from NCERT text). Empty = not yet curated.
C = []
def add(grade, subject, book, part, n, title, terms="", verified=True):
    C.append(dict(board="CBSE", grade=grade, subject=subject, book=book, part=part, number=n, title=title,
                  key_terms=[t.strip() for t in terms.split(",") if t.strip()], title_verified=verified))
S="Science"; M="Maths"; SS="Social Science"; E="English"
cu="Curiosity"
for n,t,k in [
 (1,"The Wonderful World of Science","observation, question, prediction, experiment, curiosity"),
 (2,"Diversity in the Living World","diversity, habitat, adaptation, herbs, shrubs, trees, taproot, fibrous root"),
 (3,"Mindful Eating: A Path to a Healthy Body","nutrients, carbohydrates, proteins, fats, vitamins, minerals, roughage, balanced diet, deficiency disease"),
 (4,"Exploring Magnets","magnetic material, non-magnetic material, north pole, south pole, attraction, repulsion, compass"),
 (5,"Measurement of Length and Motion","standard unit, metre, SI unit, linear motion, circular motion, periodic motion"),
 (6,"Materials Around Us","properties, transparent, translucent, opaque, soluble, insoluble, lustre, hardness"),
 (7,"Temperature and its Measurement","temperature, thermometer, degree Celsius, clinical thermometer, laboratory thermometer"),
 (8,"A Journey through States of Water","solid, liquid, gas, evaporation, condensation, melting, freezing, water cycle"),
 (9,"Methods of Separation in Everyday Life","handpicking, threshing, winnowing, sieving, sedimentation, decantation, filtration, evaporation"),
 (10,"Living Creatures: Exploring their Characteristics","living, non-living, growth, respiration, stimulus, reproduction, life cycle"),
 (11,"Nature's Treasures","natural resources, renewable, non-renewable, air, water, soil, fossil fuels, conservation"),
 (12,"Beyond Earth","star, constellation, solar system, planet, Moon, satellite, asteroid")]: add(6,S,cu,None,n,t,k)
for n,t,k in [
 (1,"The Ever-Evolving World of Science","scientific method, observation, evidence, curiosity"),
 (2,"Exploring Substances: Acidic, Basic, and Neutral","acid, base, neutral, indicator, litmus, turmeric, neutralisation"),
 (3,"Electricity: Circuits and their Components","electric cell, battery, circuit, switch, conductor, insulator, circuit symbol, filament"),
 (4,"The World of Metals and Non-metals","metal, non-metal, lustrous, malleable, ductile, sonorous, conductor"),
 (5,"Changes Around Us: Physical and Chemical","physical change, chemical change, reversible, irreversible, rusting, galvanisation, crystallisation"),
 (6,"Adolescence: A Stage of Growth and Change","adolescence, puberty, hormones, hygiene, nutrition, emotional change"),
 (7,"Heat Transfer in Nature","conduction, convection, radiation, sea breeze, land breeze, insulator"),
 (8,"Measurement of Time and Motion","time period, pendulum, speed, distance, uniform motion, non-uniform motion"),
 (9,"Life Processes in Animals","digestion, alimentary canal, saliva, stomach, small intestine, villi, absorption, large intestine, respiration"),
 (10,"Life Processes in Plants","photosynthesis, chlorophyll, stomata, xylem, phloem, transpiration, respiration"),
 (11,"Light: Shadows and Reflections","luminous, opaque, transparent, shadow, reflection, plane mirror, pinhole camera"),
 (12,"Earth, Moon, and the Sun","rotation, revolution, axis, day and night, phases of the Moon, eclipse")]: add(7,S,cu,None,n,t,k)
for n,t,k in [
 (1,"Exploring the Investigative World of Science","hypothesis, variable, fair test, data, conclusion"),
 (2,"The Invisible Living World: Beyond Our Naked Eye","microorganism, bacteria, fungi, protozoa, algae, virus, fermentation, microscope"),
 (3,"Health: The Ultimate Treasure","health, communicable disease, non-communicable disease, pathogen, vaccination, immunity, hygiene"),
 (4,"Electricity: Magnetic and Heating Effects","electric current, heating effect, magnetic effect, electromagnet, fuse"),
 (5,"Exploring Forces","force, push, pull, contact force, non-contact force, friction, gravitational force, magnetic force"),
 (6,"Pressure, Winds, Storms and Cyclones","pressure, atmospheric pressure, wind, low pressure, thunderstorm, cyclone"),
 (7,"Particulate Nature of Matter","particles, interparticle space, interparticle attraction, states of matter, diffusion"),
 (8,"Nature of Matter: Elements, Compounds and Mixtures","element, compound, mixture, atom, molecule, pure substance, symbol"),
 (9,"The Amazing World of Solutes, Solvents and Solutions","solute, solvent, solution, solubility, saturated solution, concentration"),
 (10,"Light: Mirrors and Lenses","reflection, refraction, concave, convex, focus, image, magnification"),
 (11,"Keeping Time with the Skies","Sun, Moon, calendar, lunar month, solar year, constellation"),
 (12,"How Nature Works in Harmony","ecosystem, food chain, food web, producer, consumer, decomposer, interdependence"),
 (13,"Our Home: Earth, a Unique Life Sustaining Planet","atmosphere, biosphere, habitable zone, water, ozone layer, conservation")]: add(8,S,cu,None,n,t,k)
gp="Ganita Prakash"
for n,t,k in [
 (1,"Patterns in Mathematics","number pattern, sequence, triangular numbers, square numbers"),
 (2,"Lines and Angles","point, line, ray, line segment, angle, vertex, right angle, acute angle, obtuse angle"),
 (3,"Number Play","digits, place value, palindrome, estimation"),
 (4,"Data Handling and Presentation","data, tally marks, pictograph, bar graph, scale"),
 (5,"Prime Time","factor, multiple, prime, composite, co-prime, divisibility rules"),
 (6,"Perimeter and Area","perimeter, area, square unit, rectangle, square"),
 (7,"Fractions","numerator, denominator, equivalent fractions, unit fraction, mixed fraction"),
 (8,"Playing with Constructions","compass, ruler, circle, radius, construction"),
 (9,"Symmetry","line of symmetry, reflection symmetry, rotational symmetry"),
 (10,"The Other Side of Zero","integers, negative numbers, number line, opposite numbers")]: add(6,M,gp,None,n,t,k)
for n,t,k in [
 (1,"Large Numbers Around Us","lakh, crore, place value, Indian system, international system, estimation"),
 (2,"Arithmetic Expressions","expression, value, brackets, terms, order of operations"),
 (3,"A Peek Beyond the Point","decimal, tenths, hundredths, decimal place value"),
 (4,"Expressions using Letter-Numbers","letter-number, variable, algebraic expression, formula"),
 (5,"Parallel and Intersecting Lines","parallel lines, intersecting lines, transversal, corresponding angles, alternate angles"),
 (6,"Number Play","parity, even, odd, number patterns"),
 (7,"A Tale of Three Intersecting Lines","triangle, sides, angles, angle sum property, triangle inequality"),
 (8,"Working with Fractions","multiplication of fractions, division of fractions, reciprocal")]: add(7,M,gp,1,n,t,k)
for n,t,k in [
 (1,"Geometric Twins","congruence, congruent triangles, SSS, SAS, ASA"),
 (2,"Operations with Integers","integers, addition, subtraction, multiplication, division, sign rules"),
 (3,"Finding Common Ground","common factor, common multiple, HCF, LCM"),
 (4,"Another Peek Beyond the Point","decimal multiplication, decimal division"),
 (5,"Connecting the Dots...",""),
 (6,"Constructions and Tilings","construction, tiling, tessellation, regular polygon"),
 (7,"Finding the Unknown","unknown, equation, solving, balance")]: add(7,M,gp,2,n,t,k)
for n,t,k in [
 (1,"A Square and A Cube","square number, cube number, square root, cube root"),
 (2,"Power Play","exponent, power, base, laws of exponents"),
 (3,"A Story of Numbers","number systems, numerals, place value"),
 (4,"Quadrilaterals","parallelogram, rhombus, rectangle, square, trapezium, diagonal"),
 (5,"Number Play","divisibility, number patterns"),
 (6,"We Distribute, Yet Things Multiply","distributive property, expansion, algebraic identity"),
 (7,"Proportional Reasoning-1","ratio, proportion, unitary method")]: add(8,M,gp,1,n,t,k)
for n,t,k in [
 (1,"Fractions in Disguise","percentage, fraction, decimal"),
 (2,"The Baudhayana-Pythagoras Theorem","right triangle, hypotenuse, Pythagorean triple"),
 (3,"Proportional Reasoning-2","direct proportion, inverse proportion"),
 (4,"Exploring Some Geometric Themes",""),
 (5,"Tales by Dots and Lines",""),
 (6,"Algebra Play","algebraic expression, number puzzles"),
 (7,"Area","area, parallelogram, trapezium, polygon")]: add(8,M,gp,2,n,t,k)
es="Exploring Society: India and Beyond"
for n,t,k in [
 (1,"Locating Places on the Earth","map, globe, latitude, longitude, equator, prime meridian"),
 (2,"Oceans and Continents","continent, ocean"),
 (3,"Landforms and Life","mountain, plateau, plain"),
 (4,"Timeline and Sources of History","timeline, BCE, CE, sources, archaeology"),
 (5,"India, That Is Bharat","Bharata, names of India"),
 (6,"The Beginnings of Indian Civilisation","Harappan civilisation, Indus, Sarasvati, city planning"),
 (7,"India's Cultural Roots","Vedas, Buddhism, Jainism"),
 (8,"Unity in Diversity","diversity, unity, festivals, languages"),
 (9,"Family and Community","family, community, cooperation"),
 (10,"Grassroots Democracy - Part 1: Governance","governance, democracy, legislature, executive, judiciary"),
 (11,"Grassroots Democracy - Part 2: Local Government in Rural Areas","gram sabha, gram panchayat, panchayati raj"),
 (12,"Grassroots Democracy - Part 3: Local Government in Urban Areas","municipality, municipal corporation, ward"),
 (13,"The Value of Work","economic activity, non-economic activity, paid work, unpaid work"),
 (14,"Economic Activities Around Us","primary sector, secondary sector, tertiary sector")]: add(6,SS,es,None,n,t,k)
for n,t,k in [
 (1,"Geographical Diversity of India","Himalayas, plains, plateau, desert, coast, islands"),
 (2,"Understanding the Weather","weather, temperature, humidity, rainfall, wind, air pressure"),
 (3,"Climates of India","climate, monsoon, seasons"),
 (4,"New Beginnings: Cities and States","mahajanapadas, cities, states"),
 (5,"The Rise of Empires","empire, Magadha, Maurya"),
 (6,"The Age of Reorganisation",""),
 (7,"The Gupta Era: An Age of Tireless Creativity","Gupta empire, art, science, literature"),
 (8,"How the Land Becomes Sacred","pilgrimage, sacred geography, tirtha"),
 (9,"From the Rulers to the Ruled: Types of Governments","monarchy, democracy, government"),
 (10,"The Constitution of India: An Introduction","constitution, Preamble, fundamental rights, fundamental duties"),
 (11,"From Barter to Money","barter, double coincidence of wants, money, coins, digital payment"),
 (12,"Understanding Markets","market, buyer, seller, demand, supply, price")]: add(7,SS,es,1,n,t,k)
for t,k in [("The Story of Indian Farming","agriculture, crops, irrigation"),("India and Her Neighbours","neighbouring countries"),
            ("India, a Home to Many","diversity, migration"),("Infrastructure: Engine of India's Development","infrastructure, roads, railways, energy")]:
    add(7,SS,es,2,None,t,k)  # Part 2 has 8 chapters; only 4 titles confirmed, numbering unconfirmed
for n,t,k in [
 (1,"Natural Resources and Their Use","natural resources, renewable, non-renewable, conservation"),
 (2,"Reshaping India's Political Map",""),
 (3,"The Rise of the Marathas","Marathas, Shivaji"),
 (4,"The Colonial Era in India","colonialism, East India Company"),
 (5,"Universal Franchise and India's Electoral System","universal adult franchise, election, Election Commission, voting"),
 (6,"The Parliamentary System: Legislature and Executive","Parliament, Lok Sabha, Rajya Sabha, Prime Minister, legislature, executive"),
 (7,"Factors of Production","land, labour, capital, entrepreneurship")]: add(8,SS,es,1,n,t,k)
po="Poorvi"
units6={"Fables and Folk Tales":["A Bottle of Dew","The Raven and the Fox","Rama to the Rescue"],"Friendship":["The Unlikely Best Friends","A Friend's Prayer","The Chair"],
 "Nurturing Nature":["Neem Baba","What a Bird Thought","Spices That Heal Us"],"Sports and Wellness":["Change of Heart","The Winner","Yoga: A Way of Life"],
 "Culture and Tradition":["Hamara Bharat: Incredible India!","The Kites","Ila Sachani","National War Memorial"]}
n=0
for u,ls in units6.items():
    for l in ls:
        n+=1; add(6,E,po,None,n,l,u)
for l in ["The Day the River Spoke","Try Again","Three Days to See","A Funny Man","Say the Right Thing","Paper Boats","The Tunnel","Travel","Conquering the Summit","Rani Abbakka"]:
    add(7,E,po,None,None,l,"")  # 15 lessons; 10 titles confirmed
for l in ["The Wit that Won Hearts","A Concrete Example","Wisdom Paves the Way","A Tale of Valour","Somebody's Mother","The Case of the Fifth Word","The Magic Brush of Dreams","Spectacular Wonders","The Cherry Tree","Harvest Hymn","Waiting for the Rain","Feathered Friend","Magnifying Glass"]:
    add(8,E,po,None,None,l,"")  # 15 lessons; 13 titles confirmed
