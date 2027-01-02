// Independent public knowledge, never consulted for passage-based QA.
// Facts are brief original Persian paraphrases; sources are traceable public pages.
const AzadKnowledge=(()=>{
 const checked='2027-01-01'
 const sources={
  seasonsNASA:{name:'NASA Earth Observatory — An Epic View of the Seasons',url:'https://science.nasa.gov/earth/earth-observatory/an-epic-view-of-the-seasons/'},
  seasonsSpacePlace:{name:'NASA Space Place — What Causes the Seasons?',url:'https://spaceplace.nasa.gov/seasons/en/'},
  seasonsNOAA:{name:'NOAA NCEI — Meteorological Versus Astronomical Seasons',url:'https://www.ncei.noaa.gov/news/meteorological-versus-astronomical-seasons'},
  seasonsNG:{name:'National Geographic Education — Earth-Sun Relationships',url:'https://education.nationalgeographic.org/resource/resource-library-earth-sun-relationships/'},
  waterNOAA:{name:'NOAA — The water cycle',url:'https://www.noaa.gov/education/resource-collections/freshwater/water-cycle'},
  waterNASA:{name:'NASA Science — What Is the Water Cycle?',url:'https://science.nasa.gov/kids/earth/what-is-the-water-cycle/'},
  waterInfiltrationUSGS:{name:'USGS — Infiltration and the Water Cycle',url:'https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle'},
  physicsPowerOS:{name:'OpenStax – College Physics, Power',url:'https://openstax.org/books/college-physics/pages/7-7-power'},
  physicsEnergyOS:{name:'OpenStax – Chemistry, Energy Basics',url:'https://openstax.org/books/chemistry/pages/5-1-energy-basics'},
  physicsNREL:{name:'NREL – Energy Basics, slides 3–4',url:'https://www.energy.gov/sites/default/files/2019/04/f62/Jimenez-NREL-Energy%20Basics-20190424.pdf'},
  physicsNIST:{name:'NIST – Guide to the SI, Table 3',url:'https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-4-two-classes-si-units-and-si-prefixes'},
  physicsEIA:{name:'U.S. Energy Information Administration – Measuring electricity',url:'https://www.eia.gov/energyexplained/electricity/measuring-electricity.php'},
  chemAtomsOS:{name:'OpenStax – Chemistry 2e, Phases and Classification of Matter',url:'https://openstax.org/books/chemistry-2e/pages/1-2-phases-and-classification-of-matter'},
  chemBioOS:{name:'OpenStax – Biology, Atoms, Isotopes, Ions, and Molecules',url:'https://openstax.org/books/biology/pages/2-1-atoms-isotopes-ions-and-molecules-the-building-blocks'},
  chemLibre:{name:'Chemistry LibreTexts — Atoms and Molecules',url:'https://chem.libretexts.org/Bookshelves/Introductory_Chemistry/Chemistry_for_Changing_Times_(Hill_and_McCreary)/02:_Atoms/2.06:_Atoms_and_Molecules-_Real_and_Relevant'},
  chemIUPACAtom:{name:'IUPAC Gold Book — atom (A00493)',url:'https://goldbook.iupac.org/terms/view/A00493'},
  chemIUPACMolecule:{name:'IUPAC Gold Book — molecule (M04002)',url:'https://goldbook.iupac.org/terms/view/M04002'},
  techIllinois:{name:'University of Illinois — Computer components and architecture',url:'https://courses.grainger.illinois.edu/cs102/sp2026/text/architecture.html'},
  techWisconsin:{name:'University of Wisconsin–Madison — Basic Computer Hardware Guide',url:'https://kb.wisc.edu/65254'},
  geoLatNOAA:{name:'NOAA Ocean Service — Latitude',url:'https://oceanservice.noaa.gov/facts/latitude.html'},
  geoLonNOAA:{name:'NOAA Ocean Service — Longitude',url:'https://oceanservice.noaa.gov/facts/longitude.html'},
  geoLatNG:{name:'National Geographic Education — Latitude',url:'https://education.nationalgeographic.org/resource/latitude/'},
  geoMapNG:{name:'National Geographic Education — Latitude and longitude',url:'https://education.nationalgeographic.org/resource/mapmaker-latitude-longitude/'},
  geoEquatorNG:{name:'National Geographic Education — Equator',url:'https://education.nationalgeographic.org/resource/equator/'},
  geoUSGS:{name:'USGS — Geographic point location systems, section 2.1',url:'https://pubs.usgs.gov/circ/1983/0878b/report.pdf'},

  historyHarvardPrimary:{name:'Harvard Library — Primary sources',url:'https://guides.library.harvard.edu/HistSciInfo/primary'},
  historyHarvardSecondary:{name:'Harvard Library — Secondary sources',url:'https://guides.library.harvard.edu/histsciinfo/secondary'},
  historyCornell:{name:'Cornell University Library — Types of sources',url:'https://guides.library.cornell.edu/citations_and_sources/types_of_sources'},
  historyLOC:{name:'Library of Congress — Getting started with primary sources',url:'https://www.loc.gov/static/programs/teachers/getting-started-with-primary-sources/'},
  historyCompareLOC:{name:'Library of Congress — Evaluating sources and using evidence',url:'https://blogs.loc.gov/teachers/2014/05/primary-sources-and-research-part-iii-evaluating-sources-and-using-evidence-2/'},
  historyNARA:{name:'National Archives — Analyze a written document',url:'https://www.archives.gov/education/lessons/worksheets/analyze-a-written-document-novice'},
  historyRawNARA:{name:'National Archives — History in the raw',url:'https://www.archives.gov/education/history-in-the-raw.html'},

  historyContextLOC:{name:'Library of Congress — Considering historical context',url:'https://blogs.loc.gov/teachers/2011/07/selecting-primary-sources-part-ii-considering-historical-context/'},
  historyContextHarvard:{name:'Harvard Library — Research resources: Getting started',url:'https://guides.library.harvard.edu/law/origconst'},
  historyIntermediateNARA:{name:'National Archives — Analyze a written document (intermediate)',url:'https://www.archives.gov/files/education/lessons/document-analysis/english/analyze-a-written-document-intermediate.pdf'},
  historyPurposeLOC:{name:'Library of Congress — Evaluating primary sources: Is seeing believing?',url:'https://blogs.loc.gov/teachers/2021/09/evaluating-primary-sources-is-seeing-believing/'},

  cellOS:{name:'OpenStax — Studying Cells',url:'https://openstax.org/books/biology/pages/4-1-studying-cells'},
  cellPartsOS:{name:'OpenStax — Cellular components',url:'https://openstax.org/books/biology/pages/4-5-the-cytoskeleton'},
  cellSummaryOS:{name:'OpenStax — Cells chapter summary',url:'https://openstax.org/books/biology/pages/4-chapter-summary'},
  cellMitoGenome:{name:'NHGRI — Mitochondria',url:'https://www.genome.gov/genetics-glossary/Mitochondria'},
  cellNLM:{name:'MedlinePlus Genetics — What is a cell?',url:'https://medlineplus.gov/genetics/understanding/basics/cell/'},

  meanOS:{name:'OpenStax — Prealgebra, Key Terms',url:'https://openstax.org/books/prealgebra/pages/5-key-terms'},
  meanDataOS:{name:'OpenStax — Principles of Data Science, Measures of Center',url:'https://openstax.org/books/principles-data-science/pages/3-1-measures-of-center'},
  meanMF:{name:'Math Is Fun — Average',url:'https://www.mathsisfun.com/definitions/average.html'},
  meanNIST:{name:'NIST — Engineering Statistics Handbook, Measures of Location',url:'https://itl.nist.gov/div898/handbook/eda/section3/eda351.htm'},
  fractionOS:{name:'OpenStax — Visualize Fractions',url:'https://openstax.org/books/prealgebra-2e/pages/4-1-visualize-fractions'},
  fractionMF:{name:'Math Is Fun — Fractions',url:'https://www.mathsisfun.com/fractions.html'},
  equalMF:{name:'Math Is Fun — Equivalent Fractions',url:'https://www.mathsisfun.com/equivalent_fractions.html'},
  ratioOS:{name:'OpenStax — Ratios and Rate',url:'https://openstax.org/books/prealgebra/pages/5-6-ratios-and-rate'},
  ratioMF:{name:'Math Is Fun — Ratio',url:'https://www.mathsisfun.com/definitions/ratio.html'},
  proportionOS:{name:'OpenStax — Key Concepts',url:'https://openstax.org/books/prealgebra/pages/6-key-concepts'},
  proportionMF:{name:'Math Is Fun — Proportions',url:'https://www.mathsisfun.com/algebra/proportions.html'},
  nasa:{name:'ناسا — دربارهٔ سیاره‌ها',url:'https://science.nasa.gov/solar-system/planets/'},
  siBIPM:{name:'BIPM — SI base units (مرجع اصلی سامانهٔ SI)',url:'https://www.bipm.org/en/measurement-units/si-base-units'},
  siNIST:{name:'NIST — SI Units',url:'https://www.nist.gov/pml/owm/metric-si/si-units'},
  nist:{name:'NIST — تعریف یکاهای پایهٔ SI',url:'https://www.nist.gov/si-redefinition/definitions-si-base-units'},
  si:{name:'NIST — سامانهٔ SI',url:'https://www.nist.gov/si-redefinition'},
  usgs:{name:'USGS — بارش و چرخهٔ آب',url:'https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle'}
 }
 const entries=[
  {id:'earth-seasons',topic:'فضا',title:'علت ایجاد فصل‌های زمین',answer:'فصل‌ها عمدتاً بر اثر کجی محور چرخش زمین و گردش سالانهٔ آن به دور خورشید پدید می‌آیند. در طول سال زاویهٔ تابش خورشید و مدت روشنایی روز در هر نیم‌کره تغییر می‌کند؛ تابش مستقیم‌تر و روزهای بلندتر معمولاً با تابستان همراه‌اند.',source:'seasonsNASA',sources:['seasonsNASA','seasonsNG','seasonsNOAA'],checked:'2027-01-02',groups:[['فصل','فصل ها','فصل های','فصل‌های','فصول','فصلهای'],['زمین','سال'],['چرا','علت','دلیل','چگونه','چطور','به وجود','پیدایش','ایجاد']]},
  {id:'earth-hemisphere-seasons',topic:'فضا',title:'فصل‌های مخالف دو نیم‌کره',answer:'فصل‌های نجومی دو نیم‌کرهٔ زمین برعکس هم‌اند. حدود ژوئن (خرداد و تیر)، شمال به سمت خورشید متمایل است و تابستان شمال و زمستان جنوب آغاز می‌شود؛ حدود دسامبر این وضعیت برعکس می‌شود.',source:'seasonsNASA',sources:['seasonsNASA','seasonsNG','seasonsNOAA'],checked:'2027-01-02',groups:[['نیمکره','نیم کره','نیم کره ها','نیم کره های','نیمکره های'],['شمالی','جنوبی','شمال','جنوب'],['فصل','فصل ها','فصل های','فصل‌ها','تابستان','زمستان'],['تفاوت','فرق','چرا','چگونه','چه','برعکس','مخالف','عکس']]},
  {id:'earth-season-distance',topic:'فضا',title:'فاصلهٔ زمین از خورشید و فصل‌ها',answer:'تغییر فاصلهٔ زمین از خورشید علت اصلی فصل‌ها نیست؛ عامل اصلی کجی محور زمین است. برای نمونه در نیم‌کرهٔ شمالی، زمین در بخشی از زمستان به خورشید نزدیک‌تر و در بخشی از تابستان دورتر است.',source:'seasonsSpacePlace',sources:['seasonsSpacePlace','seasonsNG'],checked:'2027-01-02',groups:[['فاصله','نزدیکی','نزدیک','دوری','دور'],['زمین'],['خورشید'],['فصل','فصل ها','فصل های','تابستان','زمستان']]},
  {id:'earth-equinox',topic:'فضا',title:'اعتدال بهاری و پاییزی',answer:'در دو اعتدال سال، خورشید بر فراز استوای زمین قرار می‌گیرد و طول روز و شب در بیشتر نقاط زمین تقریباً برابر است. اعتدال‌های مارس و سپتامبر آغاز فصل‌های بهار و پاییز نجومی‌اند، با ترتیب معکوس در دو نیم‌کره.',source:'seasonsNASA',sources:['seasonsNASA','seasonsNOAA'],checked:'2027-01-02',groups:[['اعتدال','اعتدالین','اعتدال بهاری','اعتدال پاییزی','برابری شب و روز'],['چیست','چیه','تعریف','یعنی','چه زمانی','چه','چگونه']]},
  {id:'earth-solstice',topic:'فضا',title:'انقلاب تابستانی و زمستانی',answer:'انقلاب‌های نجومی حدود ژوئن و دسامبر رخ می‌دهند؛ در این زمان‌ها یکی از نیم‌کره‌ها بیشترین تمایل رو به خورشید را دارد. در نیم‌کرهٔ شمالی، انقلاب ژوئن بلندترین روز و انقلاب دسامبر کوتاه‌ترین روز سال را رقم می‌زند؛ در جنوب برعکس است.',source:'seasonsNASA',sources:['seasonsNASA','seasonsNOAA'],checked:'2027-01-02',groups:[['انقلاب تابستانی','انقلاب زمستانی','انقلاب های نجومی','انقلاب نجومی','انقلابین','انقلاب ها'],['چیست','چیستند','چیه','تعریف','یعنی','چه زمانی','چه','چگونه']]},
  {id:'water-cycle',topic:'زمین‌شناسی',title:'چرخهٔ آب',answer:'آب پیوسته میان سطح زمین، جو و زیرزمین جابه‌جا می‌شود. از آب‌های سطحی تبخیر می‌شود، بخار با چگالش به قطره‌های ابر تبدیل می‌شود، بارش آب را به زمین بازمی‌گرداند و آب از راه رواناب یا نفوذ حرکت می‌کند. تعرق گیاهان نیز آب را به جو می‌رساند.',source:'waterNOAA',sources:['waterNOAA','waterNASA'],checked:'2027-01-02',groups:[['چرخه آب','چرخهٔ آب','چرخه هیدرولوژیک','چرخه آبی'],['مرحله','مرحله هایی','مرحله های','مراحل','مرحله‌هایی','چیست','چیه','تعریف','چگونه','چطور','یعنی']]},
  {id:'water-evaporation',topic:'زمین‌شناسی',title:'تبخیر آب',answer:'تبخیر تغییر حالت آب مایع به بخار است. انرژی لازم می‌تواند از تابش خورشید یا محیط تأمین شود و آب از سطح دریاها، رودها و خاک به جو منتقل شود.',source:'waterNOAA',sources:['waterNOAA','waterNASA'],checked:'2027-01-02',groups:[['تبخیر'],['چیست','چیه','یعنی','تعریف','چگونه','چطور']]},
  {id:'water-condensation',topic:'زمین‌شناسی',title:'چگالش بخار آب',answer:'چگالش تبدیل بخار آب به آب مایع است. با سرد شدن هوای مرطوب، قطره‌های ریز آب می‌توانند تشکیل شوند؛ ابر و شبنم از نمودهای آن هستند.',source:'waterNOAA',sources:['waterNOAA','waterNASA'],checked:'2027-01-02',groups:[['چگالش','میعان','تراکم بخار آب'],['چیست','چیه','یعنی','تعریف','چگونه','چطور']]},
  {id:'water-transpiration',topic:'زمین‌شناسی',title:'تعرق گیاهان',answer:'تعرق فرایندی است که طی آن آب جذب‌شده از خاک، بیشتر از راه برگ گیاه به صورت بخار وارد هوا می‌شود. این فرایند یکی از مسیرهای بازگشت آب به جو است.',source:'waterNOAA',sources:['waterNOAA','waterNASA'],checked:'2027-01-02',groups:[['تعرق'],['گیاه','گیاهان','برگ'],['چیست','چیه','یعنی','تعریف','چگونه','چطور']]},
  {id:'water-runoff',topic:'زمین‌شناسی',title:'رواناب سطحی',answer:'رواناب به بخشی از آب گفته می‌شود که بر سطح زمین جاری می‌شود و می‌تواند به جویبارها، رودها و دریاچه‌ها برسد. هرچه نفوذ آب در خاک کمتر باشد، امکان تشکیل رواناب بیشتر می‌شود.',source:'waterNOAA',sources:['waterNOAA','waterInfiltrationUSGS'],checked:'2027-01-02',groups:[['رواناب','روان اب','روان آب'],['چیست','چیه','یعنی','تعریف','چگونه','چطور']]},
  {id:'water-infiltration',topic:'زمین‌شناسی',title:'نفوذ آب در زمین',answer:'نفوذ یعنی عبور آب از سطح زمین به داخل خاک یا سنگ. بخشی از این آب در خاک می‌ماند و بخشی می‌تواند به عمق بیشتر برسد و ذخایر آب زیرزمینی را تغذیه کند.',source:'waterInfiltrationUSGS',sources:['waterInfiltrationUSGS','waterNOAA'],checked:'2027-01-02',groups:[['نفوذ آب','نفوذ باران','نفوذ بارش'],['خاک','زمین','زیرزمین','زیرزمینی','سنگ'],['چیست','چیه','یعنی','تعریف','چگونه','چطور']]},
  {id:'physics-energy-power',topic:'فیزیک',title:'تفاوت انرژی و توان',answer:'انرژی مقدار توانایی انجام کار یا انتقال گرما را بیان می‌کند؛ توان سرعت انجام کار یا انتقال انرژی در زمان است. مثلاً انتقال ۱۰۰ ژول در ۱۰ ثانیه، توان متوسط ۱۰ وات دارد.',source:'physicsPowerOS',sources:['physicsPowerOS','physicsNREL','physicsNIST'],checked:'2027-01-02',groups:[['انرژی'],['توان'],['تفاوت','تفاوتی','فرق','مقایسه']]},
  {id:'physics-energy',topic:'فیزیک',title:'انرژی',answer:'در فیزیک انرژی کمیتی است که در انجام کار و انتقال گرما نقش دارد؛ می‌تواند در شکل‌هایی مانند انرژی جنبشی، پتانسیل و شیمیایی ذخیره یا منتقل شود. یکای SI آن ژول است.',source:'physicsEnergyOS',sources:['physicsEnergyOS','physicsNREL','physicsNIST'],checked:'2027-01-02',groups:[['انرژی'],['چیست','چیه','تعریف','یعنی']]},
  {id:'physics-power',topic:'فیزیک',title:'توان',answer:'توان متوسط برابر مقدار انرژی منتقل‌شده تقسیم بر مدت انتقال است (P=E/t). هر وات برابر انتقال یک ژول انرژی در یک ثانیه است. توان لحظه‌ای نرخ انتقال انرژی در یک لحظه را نشان می‌دهد.',source:'physicsPowerOS',sources:['physicsPowerOS','physicsNREL','physicsNIST'],checked:'2027-01-02',groups:[['توان','توان متوسط','توان فیزیکی'],['چیست','چیه','تعریف','فرمول','محاسبه','چگونه','چطور']]},
  {id:'physics-units',topic:'فیزیک',title:'یکای انرژی و توان',answer:'در سامانهٔ SI انرژی و کار با ژول (J) و توان با وات (W) اندازه‌گیری می‌شوند. یک ژول معادل یک نیوتن‌متر و یک وات معادل یک ژول بر ثانیه است.',source:'physicsNIST',sources:['physicsNIST','physicsPowerOS','physicsNREL'],checked:'2027-01-02',groups:[['انرژی','توان'],['یکا','یکای','واحد'],['چیست','چیه','چیستند','چه','اندازه','چند','کدام']]},
  {id:'physics-kwh',topic:'فیزیک',title:'کیلووات‌ساعت',answer:'کیلووات‌ساعت (kWh) یک یکای انرژی است و مقدار انرژی مصرف‌شده با توان ثابت یک کیلووات در یک ساعت را نشان می‌دهد. ۱ کیلووات‌ساعت برابر ۳٬۶۰۰٬۰۰۰ ژول است؛ با کیلووات که یکای توان است فرق دارد.',source:'physicsEIA',sources:['physicsEIA','physicsNREL'],checked:'2027-01-02',groups:[['کیلووات ساعت','کیلوواتساعت','kwh'],['چیست','چیه','معنی','یعنی','چند ژول','تعریف','واحد']]},

  {id:'chem-atom-molecule',topic:'شیمی',title:'تفاوت اتم و مولکول',answer:'اتم واحد سازندهٔ یک عنصر است، اما مولکول از اتصال شیمیایی چند اتم تشکیل می‌شود. برای مثال، O₂ از دو اتم اکسیژن و H₂O از دو اتم هیدروژن و یک اتم اکسیژن ساخته شده است.',source:'chemAtomsOS',sources:['chemAtomsOS','chemLibre','chemIUPACMolecule'],checked:'2027-01-02',groups:[['اتم'],['مولکول'],['تفاوت','تفاوتی','فرق','مقایسه']]},
  {id:'chem-atom',topic:'شیمی',title:'اتم',answer:'اتم کوچک‌ترین واحدی است که ویژگی شیمیایی یک عنصر را حفظ می‌کند. در ساختار آن هسته‌ای با پروتون و معمولاً نوترون وجود دارد و الکترون‌ها پیرامون هسته‌اند؛ هستهٔ بیشتر اتم‌های هیدروژن فقط یک پروتون دارد.',source:'chemIUPACAtom',sources:['chemIUPACAtom','chemBioOS','chemLibre'],checked:'2027-01-02',groups:[['اتم'],['چیست','چیه','تعریف','ساختار','یعنی','از چه اجزایی']]},
  {id:'chem-molecule',topic:'شیمی',title:'مولکول',answer:'در تعریف متعارف شیمی و تعریف رسمی IUPAC، مولکول مجموعه‌ای از دست‌کم دو اتم با بار الکتریکی کل صفر است که با پیوند شیمیایی کنار هم قرار گرفته‌اند. مولکول می‌تواند از اتم‌های یک عنصر یا چند عنصر ساخته شود.',source:'chemIUPACMolecule',sources:['chemIUPACMolecule','chemAtomsOS','chemLibre'],checked:'2027-01-02',groups:[['مولکول'],['چیست','چیه','تعریف','یعنی','از چه اجزایی']]},
  {id:'chem-element-compound',topic:'شیمی',title:'عنصر و ترکیب شیمیایی',answer:'عنصر از یک نوع اتم تشکیل شده است. ترکیب شیمیایی حاوی دست‌کم دو عنصر متفاوت با نسبت مشخص است. مثلاً O₂ مولکولی از یک عنصر، ولی H₂O مولکولی از یک ترکیب است؛ همهٔ ترکیبات نیز از مولکول‌های جداگانه تشکیل نمی‌شوند.',source:'chemAtomsOS',sources:['chemAtomsOS','chemLibre'],checked:'2027-01-02',groups:[['عنصر'],['ترکیب','ترکیب شیمیایی'],['تفاوت','تفاوتی','فرق','مقایسه']]},
  {id:'chem-water-formula',topic:'شیمی',title:'فرمول مولکولی آب',answer:'فرمول مولکولی آب H₂O است: هر مولکول آن دو اتم هیدروژن و یک اتم اکسیژن دارد. عدد کوچک کنار H شمار اتم‌های هیدروژن در یک مولکول را نشان می‌دهد.',source:'chemAtomsOS',sources:['chemAtomsOS','chemLibre'],checked:'2027-01-02',groups:[['آب','h2o'],['فرمول مولکولی','فرمول شیمیایی','فرمول','چند اتم','چند هیدروژن','از چه اتم هایی']]},

  {id:'tech-cpu-memory',topic:'فناوری',title:'تفاوت حافظه و پردازنده',answer:'پردازنده دستورهای برنامه را اجرا می‌کند و عملیات حسابی و منطقی انجام می‌دهد؛ حافظهٔ اصلی (RAM) داده‌ها و دستورهای مورد نیاز برنامه‌های در حال اجرا را در دسترس پردازنده قرار می‌دهد.',source:'techIllinois',sources:['techIllinois','techWisconsin'],checked:'2027-01-02',groups:[['پردازنده','سی پی یو','cpu'],['حافظه','رم','ram'],['تفاوت','تفاوتی','فرق','مقایسه']]},
  {id:'tech-cpu',topic:'فناوری',title:'پردازندهٔ مرکزی',answer:'پردازندهٔ مرکزی یا CPU وظیفهٔ اجرای دستورهای برنامه را دارد. بخش کنترل اجرای دستورها را هماهنگ می‌کند و بخش حساب و منطق محاسبه و مقایسه را انجام می‌دهد.',source:'techIllinois',sources:['techIllinois','techWisconsin'],checked:'2027-01-02',groups:[['پردازنده','سی پی یو','cpu'],['چیست','چیه','وظیفه','کار','چه می کند','چه کاری','تعریف']]},
  {id:'tech-ram',topic:'فناوری',title:'حافظهٔ اصلی (RAM)',answer:'RAM حافظهٔ سریع و موقت برای اطلاعات و دستورهای برنامه‌های فعال است. اطلاعات حافظهٔ اصلی معمول رایانه پس از قطع برق یا خاموش شدن باقی نمی‌ماند.',source:'techWisconsin',sources:['techWisconsin','techIllinois'],checked:'2027-01-02',groups:[['رم','ram','حافظه اصلی','حافظه موقت'],['چیست','چیه','وظیفه','کار','چه کاری','تعریف','خاموش','برق']]},
  {id:'tech-storage',topic:'فناوری',title:'ذخیره‌سازی ماندگار',answer:'دستگاه ذخیره‌سازی مانند دیسک سخت یا SSD فایل‌ها و برنامه‌ها را برای استفادهٔ بعدی نگه می‌دارد. برخلاف RAM معمولی، برای حفظ فایل ذخیره‌شده نیازی به روشن ماندن کامپیوتر ندارد.',source:'techIllinois',sources:['techIllinois','techWisconsin'],checked:'2027-01-02',groups:[['ذخیره سازی','ذخیرهسازی','حافظه دائمی','حافظه ماندگار','دستگاه ذخیره'],['چیست','چیه','وظیفه','تعریف','چه کاری','خاموش']]},
  {id:'tech-ssd-hdd',topic:'فناوری',title:'تفاوت SSD و HDD',answer:'دیسک سخت (HDD) از صفحه‌های گردان مغناطیسی برای ذخیرهٔ داده استفاده می‌کند. SSD داده را در تراشه‌های حافظهٔ فلش نگه می‌دارد و قطعهٔ مکانیکی گردان برای خواندن و نوشتن ندارد.',source:'techIllinois',sources:['techIllinois','techWisconsin'],checked:'2027-01-02',groups:[['ssd','اس اس دی','دیسک حالت جامد'],['hdd','دیسک سخت','هارد دیسک'],['تفاوت','تفاوتی','فرق','مقایسه']]},

  {id:'geo-coordinates',topic:'جغرافیا',title:'مختصات جغرافیایی',answer:'برای مشخص کردن موقعیت نقطه‌ای روی زمین، معمولاً دو مختصات زاویه‌ای به کار می‌رود: عرض جغرافیایی برای جهت شمال یا جنوب نسبت به استوا و طول جغرافیایی برای جهت شرق یا غرب نسبت به نصف‌النهار مبدأ. مثلاً ۳۰ درجه شمالی و ۵۰ درجه شرقی یک جفت مختصات است.',source:'geoMapNG',sources:['geoMapNG','geoLatNOAA','geoLonNOAA','geoUSGS'],checked:'2027-01-02',groups:[['مختصات جغرافیایی','عرض و طول جغرافیایی','طول و عرض جغرافیایی','عرض جغرافیایی و طول جغرافیایی','طول جغرافیایی و عرض جغرافیایی'],['چیست','چیستند','چیه','تعریف','چگونه','چطور','چه هستند','چه مفهومی','معنی','یعنی']]},
  {id:'geo-latitude',topic:'جغرافیا',title:'عرض جغرافیایی',answer:'عرض جغرافیایی زاویهٔ موقعیت یک نقطه در شمال یا جنوب استوا است. مقدار آن از صفر درجه در استوا تا ۹۰ درجه در هر قطب تغییر می‌کند.',source:'geoLatNOAA',sources:['geoLatNOAA','geoLatNG'],checked:'2027-01-02',groups:[['عرض جغرافیایی','عرض جغرافیایی زمین'],['چیست','چیه','تعریف','چگونه','چطور','چه مفهومی','معنی','یعنی']]},
  {id:'geo-longitude',topic:'جغرافیا',title:'طول جغرافیایی',answer:'طول جغرافیایی زاویهٔ موقعیت یک نقطه در شرق یا غرب نصف‌النهار مبدأ است و تا ۱۸۰ درجه در هر جهت بیان می‌شود.',source:'geoLonNOAA',sources:['geoLonNOAA','geoMapNG','geoUSGS'],checked:'2027-01-02',groups:[['طول جغرافیایی','طول جغرافیایی زمین'],['چیست','چیه','تعریف','چگونه','چطور','چه مفهومی','معنی','یعنی']]},
  {id:'geo-equator',topic:'جغرافیا',title:'خط استوا',answer:'استوا خط فرضی پیرامون زمین در عرض جغرافیایی صفر درجه است و زمین را به نیمکرهٔ شمالی و جنوبی تقسیم می‌کند.',source:'geoLatNOAA',sources:['geoLatNOAA','geoEquatorNG'],checked:'2027-01-02',groups:[['خط استوا','استوا','دایره استوا'],['چیست','چیه','تعریف','یعنی','چه مفهومی','کجاست']]},
  {id:'geo-prime-meridian',topic:'جغرافیا',title:'نصف‌النهار مبدأ',answer:'نصف‌النهار مبدأ خط مرجع طول جغرافیایی صفر درجه است. نصف‌النهارها از قطب شمال تا قطب جنوب امتداد دارند؛ مرجع صفر به تعیین طول شرقی و غربی کمک می‌کند.',source:'geoLonNOAA',sources:['geoLonNOAA','geoMapNG'],checked:'2027-01-02',groups:[['نصف النهار مبدا','نصف النهار مبدأ','نصفالنهار مبدا','نصفالنهار مبدأ','نصف النهار صفر','نصف النهار مرجع'],['چیست','چیه','تعریف','یعنی','چه مفهومی','کجاست']]},

  {id:'history-primary',topic:'تاریخ',title:'منبع دست اول تاریخی',answer:'منبع دست اول برای پرسش پژوهشیِ تاریخی شواهد مستقیم فراهم می‌کند؛ مانند نامه، عکس یا یادداشت شاهد یک رویداد. خاطراتی که شاهد مدتی بعد نوشته است نیز می‌تواند منبع دست اول باشد.',source:'historyHarvardPrimary',sources:['historyHarvardPrimary','historyRawNARA'],checked:'2027-01-02',groups:[['منبع دست اول','منابع دست اول','منبع اولیه','منابع اولیه','منبع نخستین'],['چیست','چیستند','چیه','یعنی','تعریف','مثال','چه هستند']]},
  {id:'history-secondary',topic:'تاریخ',title:'منبع دست دوم تاریخی',answer:'منبع دست دوم گزارش یا تحلیلی است که با استفاده از شواهد و منابع پیشین به توضیح رویداد می‌پردازد، مثل بسیاری از کتاب‌ها و مقاله‌های پژوهشی تاریخ.',source:'historyHarvardSecondary',sources:['historyHarvardSecondary','historyCornell'],checked:'2027-01-02',groups:[['منبع دست دوم','منابع دست دوم','منبع ثانویه','منابع ثانویه'],['چیست','چیستند','چیه','یعنی','تعریف','مثال','چه هستند']]},
  {id:'history-document',topic:'تاریخ',title:'بررسی سند تاریخی',answer:'برای بررسی یک سند تاریخی، ابتدا نوع سند و نشانه‌های آن، نویسنده، تاریخ ایجاد و مخاطب را معلوم کن. سپس مضمون، منظور نویسنده و شواهد متن را در شرایط تاریخی زمان ایجاد بررسی کن.',source:'historyNARA',sources:['historyNARA','historyLOC'],checked:'2027-01-02',groups:[['سند تاریخی','اسناد تاریخی','مدرک تاریخی'],['تحلیل','بررسی','اعتبار','ارزیابی'],['چگونه','چطور','چیست','چه چیز','چجوری','چه نکاتی']]},
  {id:'history-corroboration',topic:'تاریخ',title:'راستی‌آزمایی منابع تاریخی',answer:'برای سنجش یک ادعای تاریخی، چند شاهد مستقل را مقایسه کن و توافق‌ها و اختلاف‌هایشان را ثبت کن. دیدگاه، هدف و شرایط تهیهٔ هر منبع را در نظر بگیر و اختلاف‌های حل‌نشده را قطعی تلقی نکن.',source:'historyCompareLOC',sources:['historyCompareLOC','historyNARA'],checked:'2027-01-02',groups:[['راستی ازمایی','اعتبارسنجی','مقایسه منابع','تطبیق منابع','بررسی اعتبار'],['تاریخ','تاریخی','منابع تاریخی'],['چگونه','چطور','چیست','چیه','چه کاری','چجوری']]},
  {id:'history-chronology',topic:'تاریخ',title:'بررسی ترتیب زمانی رویدادها',answer:'هنگام تنظیم خط زمانی تاریخ، تاریخ خود رویداد را از زمان نگارش یا انتشار منبع جدا کن. تاریخ‌های ذکرشده را با شواهد دیگر تطبیق بده و موارد نامطمئن را جداگانه علامت بزن.',source:'historyNARA',sources:['historyNARA','historyHarvardPrimary','historyLOC'],checked:'2027-01-02',groups:[['زمان بندی رویدادهای تاریخی','ترتیب زمانی','خط زمانی','گاه شماری','گاهشماری'],['چگونه','چطور','چیست','چیه','چه کاری','تدوین','تنظیم','بررسی']]},

  {id:'history-context',topic:'تاریخ',title:'بافت زمانی و تاریخی سند',answer:'شناخت بافت تاریخی نشان می‌دهد چه رویدادها، نگرش‌ها و شرایطی هنگام پدید آمدن سند وجود داشته‌اند. اگر نوشته را تنها با برداشت امروز بخوانیم ممکن است مقصود آن را اشتباه بفهمیم. زمان تولید و زمینهٔ انتشار را با پژوهش‌های تاریخی تطبیق می‌دهیم.',source:'historyContextLOC',sources:['historyContextLOC','historyContextHarvard','historyIntermediateNARA'],checked:'2027-01-02',groups:[['بافت زمانی','بافت تاریخی','زمینه تاریخی','زمینه ی تاریخی','بستر تاریخی','شرایط تاریخی'],['سند','منبع','اسناد','منابع'],['چرا','اهمیت','چیست','چه اهمیتی','چه کمکی','چگونه','چطور','نقش']]},
  {id:'history-context-clues',topic:'تاریخ',title:'سرنخ‌های تعیین زمینهٔ تاریخی',answer:'برای قرار دادن یک منبع در زمان خودش می‌توان به تاریخ ثبت‌شده، نشانی مکان، پوشش افراد، ابزارها، فناوری و نشانه‌های مادی آن دقت کرد. این سرنخ‌ها به محدود کردن دورهٔ احتمالی کمک می‌کنند، ولی باید با اطلاعات ثبت و شواهد دیگر تطبیق داده شوند.',source:'historyContextLOC',sources:['historyContextLOC','historyIntermediateNARA'],checked:'2027-01-02',groups:[['سرنخ های تاریخی','سرنخ تاریخی','سرنخ های زمانی','نشانه های زمانی','سرنخ های تعیین زمان'],['سند','منبع','عکس','تصویر'],['چه','چگونه','چطور','چیستند','چیست']]},
  {id:'history-source-purpose',topic:'تاریخ',title:'هدف پدیدآورندهٔ منبع تاریخی',answer:'هدف پدیدآورنده بر محتوایی که برای مخاطب انتخاب و برجسته می‌کند اثر دارد. برای مثال، عکس تبلیغاتی و عکس ثبت یک رویداد ممکن است تصویری متفاوت بدهند. دربارهٔ مقصود نویسنده یا سازنده از متن و نشانه‌های خود منبع شاهد بیاور، نه فقط از حدس خود.',source:'historyPurposeLOC',sources:['historyPurposeLOC','historyIntermediateNARA'],checked:'2027-01-02',groups:[['هدف نویسنده','هدف پدیداورنده','هدف سازنده','مقصود نویسنده','مقصود پدیداورنده'],['سند','منبع','تاریخی','عکس'],['چرا','چگونه','چطور','چه تاثیری','چه نقشی','چیست']]},
  {id:'history-annotation',topic:'تاریخ',title:'نشانه‌ها و حاشیه‌نویسی سند',answer:'همهٔ نشانه‌های روی سند لزوماً هم‌زمان با اصل آن پدید نیامده‌اند. مُهر، یادداشت حاشیه‌ای، شمارهٔ فهرست و توضیح بایگان را جداگانه بررسی کن و معلوم کن هر یک را چه کسی و چه زمانی افزوده است؛ تا اطلاعات بعدی را اشتباهاً به نویسندهٔ اصلی نسبت ندهی.',source:'historyContextLOC',sources:['historyContextLOC','historyIntermediateNARA'],checked:'2027-01-02',groups:[['حاشیه نویسی','حاشیه نویسی ها','یادداشت حاشیه ای','نشانه های افزوده','توضیح بایگان','مهر و حاشیه'],['سند','اسناد','منبع'],['چرا','چگونه','چطور','چیست','چه نکاتی','چه اهمیتی']]},

  {id:'cell-basics',topic:'زیست‌شناسی',title:'سلول و نقش آن',answer:'سلول واحد بنیادی ساختار و کارکرد جانداران است. بعضی جانداران تک‌سلولی‌اند؛ در بدن جانداران چندسلولی، سلول‌های تخصص‌یافته در ساخت بافت‌ها و انجام کارهای مختلف همکاری می‌کنند.',source:'cellOS',sources:['cellOS','cellNLM'],checked:'2027-01-01',groups:[['سلول چیست','سلول چیه','سلول یعنی','تعریف سلول','مفهوم سلول','وظیفه سلول','وظیفه ی سلول','نقش سلول','کار سلول','یاخته چیست']]},
  {id:'cell-membrane',topic:'زیست‌شناسی',title:'غشای سلول',answer:'غشای سلول مرز میان فضای داخل سلول و محیط بیرون است و ورود و خروج بسیاری از مواد را تنظیم می‌کند.',source:'cellPartsOS',sources:['cellPartsOS','cellNLM'],checked:'2027-01-01',groups:[['غشای سلول','غشای یاخته','غشا سلول','غشای پلاسمایی','غشای سلولی'],['چیست','چیه','کار','کاربرد','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},
  {id:'cell-nucleus',topic:'زیست‌شناسی',title:'هستهٔ سلول',answer:'هسته در سلول‌های یوکاریوتی محل نگهداری بخش عمدهٔ DNA سلول است و از طریق اطلاعات ژنتیکی در تنظیم فعالیت‌های سلول نقش دارد.',source:'cellPartsOS',sources:['cellPartsOS','cellNLM'],checked:'2027-01-01',groups:[['هسته سلول','هسته ی سلول','هسته یاخته','هسته ی یاخته','هسته در سلول'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},
  {id:'cell-ribosome',topic:'زیست‌شناسی',title:'ریبوزوم',answer:'ریبوزوم ساختاری سلولی است که اطلاعات RNA پیام‌رسان را به ترتیب اسیدهای آمینه تبدیل می‌کند و در نتیجه پروتئین می‌سازد.',source:'cellSummaryOS',sources:['cellSummaryOS','cellNLM'],checked:'2027-01-01',groups:[['ریبوزوم','ریبوزوم ها','ریبوزوم های'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی','می سازند']]},
  {id:'cell-mitochondria',topic:'زیست‌شناسی',title:'میتوکندری',answer:'میتوکندری در سلول‌های یوکاریوتیِ دارای این اندامک، در تنفس سلولی نقش دارد و بخش زیادی از ATP مورد استفادهٔ سلول را تولید می‌کند.',source:'cellSummaryOS',sources:['cellSummaryOS','cellNLM','cellMitoGenome'],checked:'2027-01-01',groups:[['میتوکندری','میتوکندری ها'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},
  {id:'cell-cytoplasm',topic:'زیست‌شناسی',title:'سیتوپلاسم',answer:'در سلول یوکاریوتی، سیتوپلاسم بخش داخل غشای سلول و خارج از هسته است؛ اندامک‌ها و مایع درون‌سلولی در این بخش قرار دارند و واکنش‌های فراوانی در آن انجام می‌شود.',source:'cellPartsOS',sources:['cellPartsOS','cellNLM'],checked:'2027-01-01',groups:[['سیتوپلاسم','سیتو پلاسم'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},

  {id:'math-arithmetic-mean',topic:'ریاضی',title:'میانگین حسابی',answer:'برای میانگین حسابی یک مجموعهٔ غیرتهی از اعداد، مجموع اعداد را بر تعدادشان تقسیم می\u200cکنیم. مثلاً میانگین ۴، ۸ و ۱۲ برابر ۲۴÷۳ یعنی ۸ است.',source:'meanOS',sources:["meanOS", "meanMF", "meanNIST"],checked:'2027-01-02',groups:[["میانگین حسابی", "میانگین اعداد", "میانگین داده ها", "میانگین"], ["چیست", "چیه", "تعریف", "تعریفی", "یعنی", "فرمول", "چگونه", "چطور", "محاسبه"]]},
  {id:'math-median',topic:'ریاضی',title:'میانهٔ آماری',answer:'داده\u200cها را از کوچک به بزرگ مرتب می\u200cکنیم. اگر تعدادشان فرد باشد، مقدار وسط میانه است؛ اگر زوج باشد، میانگین حسابی دو مقدار وسط را می\u200cگیریم. مثلاً میانهٔ ۱، ۳، ۵ و ۹ برابر ۴ است.',source:'meanDataOS',sources:["meanDataOS", "meanNIST"],checked:'2027-01-02',groups:[["میانه", "میانه آماری"], ["چیست", "چیه", "تعریف", "یعنی", "فرمول", "چگونه", "چطور", "محاسبه"]]},
  {id:'math-mode',topic:'ریاضی',title:'نما در آمار',answer:'نما یا مد، مقداری است که بیشترین بار در داده\u200cها رخ می\u200cدهد. ممکن است چند مقدار بیشترین فراوانی یکسان داشته باشند. مثلاً در ۲، ۲، ۶ و ۸، نما ۲ است.',source:'meanOS',sources:["meanOS", "meanNIST"],checked:'2027-01-02',groups:[["نما", "مد", "نمای آماری", "مد آماری"], ["آمار", "اماری", "آماری", "فراوانی", "داده", "داده ها"], ["چیست", "چیه", "تعریف", "یعنی", "چگونه", "چطور", "محاسبه"]]},
  {id:'math-mean-median',topic:'ریاضی',title:'تفاوت میانگین و میانه',answer:'میانگین حسابی از جمع همهٔ مقادیر و تقسیم بر تعداد به دست می\u200cآید؛ میانه به ترتیب داده\u200cها و مقدار یا دو مقدار وسط وابسته است. برای مثال در ۱، ۲ و ۱۲ میانگین ۵ و میانه ۲ است.',source:'meanDataOS',sources:["meanDataOS", "meanNIST"],checked:'2027-01-02',groups:[["میانگین"], ["میانه"], ["تفاوت", "فرق", "تفاوتی", "مقایسه"]]},
  {id:'math-mean-outlier',topic:'ریاضی',title:'اثر دادهٔ پرت بر میانگین',answer:'یک مقدار بسیار بزرگ یا کوچک می\u200cتواند میانگین حسابی را جابه\u200cجا کند. مثال: میانگین ۲، ۳ و ۴ برابر ۳ است؛ اگر ۴ به ۱۰۰ تبدیل شود، میانگین ۳۵ می\u200cشود ولی میانه همچنان ۳ است.',source:'meanDataOS',sources:["meanDataOS", "meanNIST"],checked:'2027-01-02',groups:[["میانگین"], ["داده پرت", "مقدار پرت", "مقادیر پرت", "داده های پرت", "عدد پرت", "مقدار دورافتاده"], ["اثر", "تاثیر", "تأثیر", "چرا", "چگونه", "چطور", "چه"]]},
  {id:'math-mean-sum',topic:'ریاضی',title:'رابطهٔ میانگین، مجموع و تعداد',answer:'از تعریف میانگین نتیجه می\u200cشود که مجموع اعداد برابر میانگین حسابی ضرب در تعداد آن\u200cهاست. مثلاً اگر میانگین ۵ عدد برابر ۷ باشد، مجموع آن\u200cها ۳۵ خواهد بود.',source:'meanOS',sources:["meanOS", "meanNIST"],checked:'2027-01-02',groups:[["میانگین"], ["مجموع", "جمع"], ["تعداد", "چگونه", "چطور", "رابطه", "فرمول"]]},
  {id:'fraction-meaning',topic:'ریاضی',title:'کسر',answer:'کسر a/b با مخرج غیرصفر، حاصل تقسیم a بر b است. برای نمونه، ۳/۵ می‌تواند سه قسمت از پنج قسمت مساوی یک کل را نشان دهد.',source:'fractionOS',sources:['fractionOS','fractionMF'],groups:[['کسر چیست','کسر چیه','کسر یعنی','تعریف کسر','مفهوم کسر']]},
  {id:'fraction-parts',topic:'ریاضی',title:'صورت و مخرج کسر',answer:'صورت عدد بالای خط کسر و مخرج عدد پایین آن است. در نمایش قسمت‌های مساوی یک کل، مخرج تعداد همهٔ قسمت‌ها و صورت تعداد قسمت‌های در نظر گرفته‌شده است.',source:'fractionOS',sources:['fractionOS','fractionMF'],groups:[['صورت','مخرج'],['کسر'],['یعنی','چیست','چیه','چه مفهومی','نشان','تعریف']]},
  {id:'equal-fractions',topic:'ریاضی',title:'کسرهای مساوی',answer:'کسرهای هم‌ارز مقدار یکسانی دارند. ضرب صورت و مخرج در یک عدد غیرصفر، مقدار کسر را عوض نمی‌کند؛ مثلاً ۲/۳ و ۶/۹ برابرند.',source:'fractionOS',sources:['fractionOS','equalMF'],groups:[['کسرهای هم ارز','کسرهای معادل','کسرهای مساوی','کسرهای برابر','کسر هم ارز','کسر مساوی','کسر معادل'],['چیست','چیه','یعنی','چگونه','چطور','تعریف']]},
  {id:'ratio-meaning',topic:'ریاضی',title:'نسبت',answer:'نسبت رابطهٔ دو مقدار را از راه تقسیم بیان می‌کند؛ مثلاً نسبت ۴ به ۷ را می‌توان ۴:۷ نوشت.',source:'ratioOS',sources:['ratioOS','ratioMF'],groups:[['نسبت چیست','نسبت چیه','نسبت یعنی','تعریف نسبت','مفهوم نسبت'],['ریاضی','مقدار','عدد','نسبت']]},
  {id:'proportion-meaning',topic:'ریاضی',title:'تناسب',answer:'تناسب یعنی برابری دو نسبت، مانند ۴/۵ = ۸/۱۰ که هر دو مخرج غیرصفرند.',source:'proportionOS',sources:['proportionOS','proportionMF'],groups:[['تناسب چیست','تناسب چیه','تناسب یعنی','تعریف تناسب','مفهوم تناسب']]},

  {id:'planets-count',topic:'فضا',title:'تعداد سیاره‌های منظومهٔ شمسی',answer:'منظومهٔ شمسی هشت سیاره دارد.',source:'nasa',groups:[['سیاره','سیارات','سیاره ها','سیاره های'],['تعداد','چند','چندتا','شمار'],['منظومه شمسی','منظومه خورشیدی']]},
  {id:'planets-order',topic:'فضا',title:'نام سیاره‌های منظومهٔ شمسی',answer:'به ترتیب فاصله از خورشید: عطارد، زهره، زمین، مریخ، مشتری، زحل، اورانوس و نپتون.',source:'nasa',groups:[['سیاره','سیارات','سیاره ها','سیاره های'],['نام','اسم','فهرست','کدام'],['منظومه شمسی','منظومه خورشیدی']]},
  {id:'si-base-units',topic:'اندازه‌گیری',title:'هفت یکای پایهٔ SI',answer:'یکاهای پایهٔ SI برای زمان، طول، جرم، جریان الکتریکی، دمای ترمودینامیکی، مقدار ماده و شدت نور به\u200cترتیب ثانیه (s)، متر (m)، کیلوگرم (kg)، آمپر (A)، کلوین (K)، مول (mol) و کاندلا (cd) هستند.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[["si", "اس ای", "اس آی", "سامانه بین المللی"], ["پایه"], ["چه هستند", "چیستند", "نام", "فهرست", "کدام", "چه یکاهایی", "چه واحدهایی"]]},
  {id:'si-current',topic:'اندازه‌گیری',title:'یکای جریان الکتریکی',answer:'آمپر با نماد A، یکای پایهٔ جریان الکتریکی در SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[["جریان الکتریکی", "جریان برق"], ["یکا", "یکای", "یکایی", "واحد", "واحدش", "اندازه گیری"]]},
  {id:'si-temperature',topic:'اندازه‌گیری',title:'یکای دمای ترمودینامیکی',answer:'کلوین با نماد K، یکای پایهٔ دمای ترمودینامیکی در SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[["دمای ترمودینامیکی", "دما", "دمای مطلق"], ["یکا", "یکای", "یکایی", "واحد", "واحدش"], ["si", "اس ای", "اس آی", "پایه", "ترمودینامیکی", "مطلق"]]},
  {id:'si-amount',topic:'اندازه‌گیری',title:'یکای مقدار ماده',answer:'مول با نماد mol، یکای پایهٔ مقدار ماده در SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[["مقدار ماده", "مقدار مواد"], ["یکا", "یکای", "یکایی", "واحد", "واحدش"]]},
  {id:'si-luminous',topic:'اندازه‌گیری',title:'یکای شدت نور',answer:'کاندلا با نماد cd، یکای پایهٔ شدت نور در یک جهت معین در SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[["شدت نور", "شدت نورانی"], ["یکا", "یکای", "یکایی", "واحد", "واحدش"]]},
  {id:'si-derived',topic:'اندازه‌گیری',title:'یکاهای مشتق SI',answer:'یکاهای مشتق از ترکیب توان\u200cهای یکاهای پایه ساخته می\u200cشوند؛ مانند متر مربع برای مساحت، متر مکعب برای حجم و متر بر ثانیه برای سرعت.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[["مشتق", "مشتق شده", "فرعی"], ["یکا", "یکای", "یکاهای", "واحد", "واحدهای"], ["چیست", "چیستند", "چه هستند", "تعریف", "مثال", "چگونه", "یعنی"]]},
  {id:'si-count',topic:'اندازه‌گیری',title:'تعداد یکاهای پایهٔ SI',answer:'سامانهٔ بین‌المللی یکاها (SI) هفت یکای پایه دارد.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[['si','اس ای','اس آی','سامانه بین المللی'],['پایه'],['چند','تعداد','شمار']]},
  {id:'si-length',topic:'اندازه‌گیری',title:'یکای پایهٔ طول',answer:'متر (m) یکای پایهٔ طول در سامانهٔ SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[['طول'],['یکا','یکای','یکایی','واحد','واحدش','اندازه گیری']]},
  {id:'si-mass',topic:'اندازه‌گیری',title:'یکای پایهٔ جرم',answer:'کیلوگرم (kg) یکای پایهٔ جرم در سامانهٔ SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[['جرم'],['یکا','یکای','یکایی','واحد','واحدش','اندازه گیری']]},
  {id:'si-time',topic:'اندازه‌گیری',title:'یکای پایهٔ زمان',answer:'ثانیه (s) یکای پایهٔ زمان در سامانهٔ SI است.',source:'siBIPM',sources:['siBIPM','siNIST'],checked:'2027-01-02',groups:[['زمان'],['یکا','یکای','یکایی','واحد','واحدش','اندازه گیری']]},
  {id:'light-vacuum',topic:'فیزیک',title:'سرعت نور در خلأ',answer:'سرعت نور در خلأ دقیقاً ۲۹۹٬۷۹۲٬۴۵۸ متر بر ثانیه است.',source:'nist',groups:[['نور'],['سرعت','تندی'],['خلا','خلاء','خلأ']]},
  {id:'precipitation',topic:'زمین‌شناسی',title:'بارش در چرخهٔ آب',answer:'بارش انتقال آب از ابرها به سطح زمین، برای نمونه به شکل باران، برف یا تگرگ است.',source:'usgs',sources:['usgs','waterNOAA','waterNASA'],checked:'2027-01-02',groups:[['بارش'],['چیست','چیه','یعنی','تعریف','چه چیزی']]}
 ]
 const topics=[
  ['ریاضی','مفهوم کسر و نسبت چیست؟'],['زیست‌شناسی','وظیفهٔ سلول در بدن موجود زنده چیست؟'],
  ['تاریخ','چگونه می‌توان زمان‌بندی رویدادهای تاریخی را با منبع معتبر بررسی کرد؟'],
  ['جغرافیا','عرض و طول جغرافیایی چگونه تعریف می‌شوند؟'],
  ['فناوری','تفاوت حافظه و پردازنده در رایانه چیست؟'],['شیمی','اتم و مولکول چه تفاوتی دارند؟'],
  ['فیزیک','انرژی و توان چه تفاوتی دارند؟'],['زمین‌شناسی','چرخهٔ آب چه مرحله‌هایی دارد؟'],
  ['فضا','چرا زمین فصل‌های مختلف دارد؟'],['اندازه‌گیری','یکاهای پایهٔ SI چه هستند؟']
 ]
 // Second curriculum tier: unanswered public educational probes guide the next topic
 // once the original baseline probes are covered. No private inputs are reused.
 const nextTier=[
  ['ریاضی','میانگین حسابی چیست؟','math-arithmetic-mean',['arithmetic mean definition formula','mean average examples arithmetic']],
  ['زیست‌شناسی','فتوسنتز چیست؟','bio-photosynthesis',['photosynthesis definition plants','photosynthesis light carbon dioxide water']],
  ['تاریخ','چرا در تاریخ باید بافت زمانی سند را بررسی کرد؟','history-context',['historical context primary source analysis','contextualizing historical evidence']],
  ['جغرافیا','مقیاس نقشه چیست؟','geo-map-scale',['map scale definition ratio','map scale distance geography']],
  ['فناوری','شبکهٔ رایانه‌ای چیست؟','tech-network',['computer network definition','computer network devices communication']],
  ['شیمی','پیوند شیمیایی چیست؟','chem-bond',['chemical bond definition','chemical bonding ionic covalent']],
  ['فیزیک','قانون دوم نیوتن چیست؟','physics-newton-second',['Newton second law force mass acceleration','Newton second law definition']],
  ['زمین‌شناسی','سنگ‌های رسوبی چگونه تشکیل می‌شوند؟','earth-sedimentary',['sedimentary rock formation','sedimentary rocks compaction cementation']],
  ['فضا','ماه گرفتگی چگونه رخ می‌دهد؟','space-lunar-eclipse',['lunar eclipse definition Earth shadow','how lunar eclipses occur']],
  ['اندازه‌گیری','پیشوندهای SI چه کاربردی دارند؟','si-prefixes',['SI prefixes decimal multiples','SI prefixes names symbols']]
 ]
 function studyOptions(){return nextTier.map(([topic,question,expected,queries])=>({topic,question,expected,queries:[...queries]}))}
 const norm=s=>' '+String(s).normalize('NFKC').toLowerCase().replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/ء/g,'').replace(/[ۀة]/g,'ه').replace(/[\u064b-\u065f]/g,'').replace(/‌/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' '
 function lookup(question){
  if(typeof question!=='string'||question.length>300||/نیست|نمی|نبود|استثنا|غیر از|به جز/.test(question))return null
  const q=norm(question)
  const sumIntent=['رابطه مجموع','رابطه جمع','مجموع اعداد را','جمع اعداد را','مجموع داده ها را','مجموع را','جمع را'].some(w=>q.includes(norm(w)))||q.startsWith(norm('مجموع'))||q.startsWith(norm('جمع'))
  const hits=entries.filter(e=>e.groups.every(group=>group.some(w=>q.includes(norm(w)))))
   .filter(e=>!['math-arithmetic-mean','math-median'].includes(e.id)||!(
    q.includes(norm('میانگین'))&&q.includes(norm('میانه'))&&['تفاوت','تفاوتی','فرق','مقایسه'].some(w=>q.includes(norm(w)))))
   .filter(e=>e.id!=='math-arithmetic-mean'||!['پرت','دورافتاده'].some(w=>q.includes(norm(w)))&&!sumIntent)
   .filter(e=>e.id!=='math-mean-sum'||sumIntent)
   .filter(e=>e.id!=='si-base-units'||!['چند','تعداد','شمار'].some(w=>q.includes(norm(w))))
   .filter(e=>e.id!=='fraction-meaning'||!['صورت','مخرج'].some(w=>q.includes(norm(w))))
   .filter(e=>e.id!=='cell-basics'||!['غشا','غشای','هسته','ریبوزوم','میتوکندری','سیتوپلاسم'].some(w=>q.includes(norm(w))))
   .filter(e=>!['physics-power','physics-units','physics-energy-power'].includes(e.id)||!q.includes(norm('می توان'))||q.replaceAll(norm('می توان'),' ').includes(norm('توان'))||q.includes(norm('انرژی')))
   .filter(e=>!['physics-energy','physics-power'].includes(e.id)||!(
    ['یکا','یکای','واحد'].some(w=>q.includes(norm(w)))||
    q.includes(norm('انرژی'))&&q.includes(norm('توان'))&&['تفاوت','تفاوتی','فرق','مقایسه'].some(w=>q.includes(norm(w)))||
    ['کیلووات ساعت','کیلوواتساعت','kwh'].some(w=>q.includes(norm(w)))))
   .filter(e=>!['chem-atom','chem-molecule'].includes(e.id)||!(
    q.includes(norm('اتم'))&&q.includes(norm('مولکول'))&&['تفاوت','تفاوتی','فرق','مقایسه'].some(w=>q.includes(norm(w)))))
   .filter(e=>!['tech-cpu','tech-ram'].includes(e.id)||!(
    ['پردازنده','سی پی یو','cpu'].some(w=>q.includes(norm(w)))&&
    ['حافظه','رم','ram'].some(w=>q.includes(norm(w)))&&
    ['تفاوت','تفاوتی','فرق','مقایسه'].some(w=>q.includes(norm(w)))))
   .filter(e=>!['geo-latitude','geo-longitude'].includes(e.id)||!(q.includes(norm('عرض'))&&q.includes(norm('طول'))))
  const historySpecific=hits.filter(e=>['history-context','history-context-clues','history-source-purpose','history-annotation'].includes(e.id))
  const narrowed=historySpecific.length===1?hits.filter(e=>e.id!=='history-document'):hits
  const specific=narrowed.filter(e=>e.id==='earth-season-distance'||e.id==='earth-hemisphere-seasons')
  const filtered=specific.length===1?narrowed.filter(e=>e.id!=='earth-seasons'):narrowed
  if(filtered.length!==1)return null
  const {id,topic,title,answer,source,sources:refs,checked:entryDate}=filtered[0]
  const verified=(refs||[source]).map(key=>({...sources[key],checked:entryDate||checked}))
  return {id,topic,title,answer,source:verified[0],sources:verified,confidence:refs?'cross-checked':'single-source'}
 }
 function nextStudy(educationalFailures=[]){
  // Only curriculum-topic tags from independent educational checks may affect
  // ordering; never copy private/user questions or PersianQA into research.
  const failures=new Set(Array.isArray(educationalFailures)?educationalFailures:[])
  const ranked=topics.map(([topic,question],index)=>({topic,question,index,coverage:entries.filter(e=>e.topic===topic).length,failed:failures.has(topic)}))
   .sort((a,b)=>Number(b.failed)-Number(a.failed)||a.coverage-b.coverage||a.index-b.index)
  if(!ranked.some(x=>x.failed)){
   const pending=studyOptions().map((x,index)=>({...x,index,coverage:entries.filter(e=>e.topic===x.topic).length}))
    .filter(x=>lookup(x.question)?.id!==x.expected).sort((a,b)=>a.coverage-b.coverage||a.index-b.index)
   if(pending.length){
    const {topic,question,coverage,expected}=pending[0]
    return {topic,question,coverage,expected,tier:2,status:'needs-source-verification'}
   }
  }
  const {topic,question,coverage}=ranked[0]
  return {topic,question,coverage,status:'needs-source-verification'}
 }
 function inventory(){return topics.map(([topic])=>({topic,count:entries.filter(e=>e.topic===topic).length}))}
 return {lookup,nextStudy,studyOptions,inventory,size:entries.length}
})();
if(typeof module!=='undefined')module.exports=AzadKnowledge
