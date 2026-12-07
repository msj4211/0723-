// 속편한 체크 (Inner Comfort Check) 영어판 문구 (2026-12-03)
// index.html의 ORGANS(한국어)와 같은 순서·같은 개수로 맞춘다. 저장·전송되는 결과 데이터는
// 원장님 화면과 비교 기능을 위해 한국어 그대로 두고, 화면에 보이는 글만 영어로 바꾼다.
window.BODY_EN = {
  organs: {
    stomach: {
      name: 'Stomach', short: 'The pot that receives and breaks down food',
      intro: 'The stomach is a pot that <b>receives food, breaks it down and sends it downward</b>. It is very sensitive to the autonomic nervous system: it moves well when you are relaxed and stiffens when you are tense. That is why it is sometimes called the organ that feels emotions',
      items: [
        { q: 'Do you often feel bloated or get indigestion?', t: 'Weak digestive power', d: 'The stomach’s power to break down food and send it down has weakened' },
        { q: 'Do you burp a lot or get acid reflux?', t: 'Stomach energy rising upward', d: 'Stomach energy that should move down is rising up instead' },
        { q: 'Does your stomach hurt when you are stressed?', t: 'Stress pressing on the stomach', d: 'Blocked liver energy presses on the stomach, causing indigestion and heartburn (liver–stomach disharmony)' },
        { q: 'Do you have two or more of: heartburn, bad breath, breakouts around the mouth?', t: 'Heat in the stomach', d: 'Heat has built up in the stomach. The stomach channel passes around the mouth and jaw, so breakouts there are read together (stomach heat)' },
        { q: 'Do you have little appetite and low energy?', t: 'Weak stomach and spleen energy', d: 'Appetite is a sign of recovery power. The stomach and spleen are both worn out' },
        { q: 'Do you keep eating and find it hard to control your appetite?', t: 'Excess appetite from stomach heat', d: 'Heat in the stomach makes its receiving power too strong' }
      ],
      combos: [
        'If burping/reflux comes with stress-related heartburn, stress is likely the cause',
        'If indigestion comes with poor appetite, the spleen is weaker than the stomach',
        'If heartburn/breakouts come with appetite control problems, there is heat in the stomach'
      ],
      tips: ['Don’t skip breakfast (7–9 a.m. is when the stomach is most active)', 'Eat slowly and chew well', 'When you are angry or tense, calm your breathing before eating'],
      flags: 'black stools, vomiting blood or unexplained ongoing weight loss'
    },
    kidney: {
      name: 'Kidneys', short: 'The vault of inborn strength · water management',
      intro: 'In physiology, the kidneys are <b>a water filter that cleans the blood</b>. In Korean medicine, they are <b>the vault of your inborn strength and the water department</b>. They are linked to bones, teeth, lower back, hair and ears, so most age-related changes belong to the kidneys',
      items: [
        { q: 'Do your lower back or knees ache?', t: 'Weak kidney energy', d: 'The kidneys are said to nourish the bones and lower back. When the vault runs low, the back and knees ache first' },
        { q: 'Do you hear ringing in your ears?', t: 'Low inborn strength', d: 'Kidney energy opens into the ears. When the vault runs low, hearing can dull and ringing can appear' },
        { q: 'Do you tire easily and struggle to get up in the morning?', t: 'Low staying power', d: 'The power to warm the body and keep going is running short' },
        { q: 'Does your face often look puffy in the morning?', t: 'Slow water metabolism', d: 'The power to manage body water has weakened, so water collects' },
        { q: 'Do you have dark circles, pigmentation or a dull complexion?', t: 'Liver and kidneys both dry', d: 'The liver and kidneys share the same root. When both lack moisture, the under-eyes and complexion look darker (liver–kidney yin deficiency)' },
        { q: 'Is your hair thinning, or do you feel you are aging quickly?', t: 'Low inborn strength', d: 'When the vault is full, hair is said to stay dark and thick' }
      ],
      combos: [],
      tips: ['Keep your lower back, lower belly and feet warm', 'Cut down on salty food little by little (a little saltiness helps, too much harms)', 'Rest and don’t overdo it between 5 and 7 p.m.', 'Get enough sleep'],
      flags: 'blood in the urine, or flank/back pain with fever'
    },
    liver: {
      name: 'Liver', short: 'The traffic manager that keeps things flowing',
      intro: 'In physiology, the liver is <b>the body’s chemical factory and detox center</b>. In Korean medicine, it is <b>the traffic manager that keeps energy and blood flowing, and a storehouse for blood</b>. Holding things in blocks it, and when blockage builds up it turns to heat and rises',
      items: [
        { q: 'Do you feel stuffy inside and sigh often? Is your side tight?', t: 'Blocked liver energy', d: 'The most common state, from holding in stress (liver qi stagnation)' },
        { q: 'Do you get angry easily or flare up? Does your face flush?', t: 'Blockage turned to fire', d: 'Blocked energy has turned to heat and is rising (liver fire)' },
        { q: 'Do you get indigestion when you are stressed?', t: 'Liver pressing on the stomach', d: 'A liver blocked by stress presses on the stomach and spleen (liver–stomach disharmony)' },
        { q: 'Are your eyes blurry, or do you get numbness or cramps in your hands and feet?', t: 'Blood storehouse running empty', d: 'Liver blood isn’t nourishing the eyes and tendons (liver blood deficiency)' },
        { q: 'Do you often wake between 1 and 3 a.m.?', t: 'Liver not resting', d: '1–3 a.m. is the liver’s time. Deep sleep then is said to let the liver refill blood' },
        { q: 'Do you get irritable and have breast pain before your period?', t: 'Blocked liver energy', d: 'Blocked liver energy shows up as premenstrual irritability and breast pain' },
        { q: 'Has your pigmentation darkened or your face become dull?', t: 'Blood stagnant or dry', d: 'The liver is blocked so blood lingers, or the liver and kidneys both lack moisture' },
        { q: 'Do you have headaches, a stiff neck or dizziness?', t: 'Energy floating upward', d: 'The lower body is empty, so energy floats upward (liver yang rising)' }
      ],
      combos: [
        'If it leans toward stuffiness, indigestion and premenstrual irritability, blockage (liver qi stagnation) is at the center',
        'If it leans toward flaring up and a flushed face, the blockage has turned to fire',
        'If it leans toward blurry eyes and numbness, blood is running low'
      ],
      tips: ['Go to bed early so you sleep deeply from 1 to 3 a.m.', 'Don’t hold in hurt or anger; let it out by talking or writing', 'Cut down on alcohol and late-night snacks', 'Once a day, stretch and breathe out long and slow'],
      flags: 'yellowing of the whites of the eyes or skin'
    },
    lung: {
      name: 'Lungs', short: 'The shield for breath and skin',
      intro: 'In physiology, the lungs are <b>a ventilation system that breathes and protects the body</b>. In Korean medicine, they are <b>the manager that spreads energy through the body and builds a shield through the skin</b>. The skin is even seen as the lungs showing on the outside, so they are the organ closest to the skin barrier',
      items: [
        { q: 'Is your skin dry and flaky?', t: 'Lungs lacking moisture', d: 'The lungs aren’t sending moisture out to the skin (lung yin deficiency)' },
        { q: 'Is your skin so sensitive that everything stings?', t: 'Weak skin shield', d: 'Weak lung energy has thinned the skin’s shield' },
        { q: 'Do you have eczema, hives or itching?', t: 'Weak lungs letting wind in', d: 'Outside irritants (wind) have slipped in through a weak shield' },
        { q: 'Do you have rhinitis or a often blocked nose?', t: 'Weak lungs and nose', d: 'The nose is the gate of the lungs. When the lungs are weak, a blocked nose and rhinitis are common' },
        { q: 'Do you catch colds often and recover slowly?', t: 'Weak lung energy', d: 'The power to keep outside influences out has weakened (lung qi deficiency)' },
        { q: 'Do you feel sad for no reason and sigh lately?', t: 'Sadness pressing on the lungs', d: 'Sadness is the emotion of the lungs. Long-lasting sadness drains energy and tightens breathing' },
        { q: 'Are you constipated, with skin that’s also not doing well?', t: 'Lungs and large intestine blocked', d: 'The large intestine, the lungs’ partner, can’t clear waste, so it shows on the skin' },
        { q: 'Do you cough or wake between 3 and 5 a.m.?', t: 'Lungs not resting', d: '3–5 a.m. is the lungs’ time' },
        { q: 'Are you short of breath, with a weak voice?', t: 'Weak lung energy', d: 'The lungs, which govern breathing, have lost strength (lung qi deficiency)' }
      ],
      combos: [
        'If it leans toward sensitivity, frequent colds and shortness of breath, energy is lacking (lung qi deficiency)',
        'If it leans toward dryness and flaking, moisture is lacking (lung yin deficiency)'
      ],
      tips: ['Keep indoor air from getting too dry', 'Drink water little and often rather than a lot at once', 'Spend a few minutes a day breathing slowly and deeply', 'Let sadness out by talking or writing'],
      flags: 'blood in phlegm, breathlessness that makes it hard to talk, or a lasting high fever'
    },
    intestine: {
      name: 'Intestines', sub: 'Small · large intestine', short: 'The passage that sorts and clears',
      intro: 'In physiology, the intestines are <b>a long tube that absorbs nutrients, takes back water and clears waste</b>, and a center of immunity and mood. In Korean medicine, the small intestine separates the clear from the cloudy and the large intestine clears waste. That is why clean intestines are said to mean clear skin',
      items: [
        { q: 'Are you constipated, with hard stools?', t: 'Dry intestines', d: 'There isn’t enough moisture to move stools along, like a boat stuck in a dried-up river (intestinal dryness)' },
        { q: 'Does your belly feel bloated and gassy?', t: 'Blocked energy', d: 'Intestinal energy is blocked, so gas builds up' },
        { q: 'Do you get diarrhea or constipation when stressed?', t: 'Stress-sensitive gut', d: 'The gut reacts right away when you are tense' },
        { q: 'Do you get diarrhea whenever you have something cold?', t: 'Cold intestines', d: 'The intestines and spleen have become cold' },
        { q: 'Are your stools sticky with a strong smell?', t: 'Heat and dampness in the gut', d: 'Greasy, spicy and sweet food has built up heat and dampness (large intestine damp-heat)' },
        { q: 'Do you often get breakouts around the mouth or beside the nose?', t: 'Heat in the large intestine', d: 'The large intestine channel passes around the mouth and beside the nose, so breakouts there are read together' },
        { q: 'Does your skin flare up when you are constipated?', t: 'Lungs and large intestine blocked', d: 'The large intestine can’t clear waste, so it shows on the skin' },
        { q: 'Do you stay thin and low on energy even when you eat?', t: 'Poor absorption', d: 'The power to take what you eat into your body has weakened' },
        { q: 'Does urination sting, and do you often get mouth ulcers?', t: 'Heart heat moving to the small intestine', d: 'The small intestine is the heart’s partner. When heart heat moves down, urination stings and the mouth gets sores' }
      ],
      combos: [
        'If you are constipated with hard stools and a dry mouth and skin, the intestines are dry',
        'If your belly is bloated and it gets worse with stress, energy is blocked'
      ],
      tips: ['Drink enough water', 'Set a regular morning bathroom time (5–7 a.m. is the large intestine’s time)', 'Cut down on cold and greasy food', 'When you are tense, keep your belly warm'],
      flags: 'blood in the stools or black stools, or unexplained ongoing weight loss'
    },
    heart: {
      name: 'Heart', short: 'The home where the mind rests',
      intro: 'The heart is <b>a pump that sends blood around the body</b>, and in Korean medicine it is <b>where the mind rests</b>. That is why sleep, memory, focus and peace of mind are all linked to the heart',
      items: [
        { q: 'Does your heart race, and do you get breathless and sweaty with little movement?', t: 'Weak heart energy', d: 'The power that keeps the heart beating is running low (heart qi deficiency)' },
        { q: 'Is it hard to fall asleep, with many dreams and forgetfulness?', t: 'Heart blood running low', d: 'Using up blood with too much thinking wears out both the heart and spleen (heart–spleen deficiency)' },
        { q: 'Do you sweat in your sleep, have hot palms and soles, and wake often?', t: 'Heart lacking moisture', d: 'Water below can’t cool the fire above (heart yin deficiency)' },
        { q: 'Do you get sores in your mouth or on the tip of your tongue, a flushed face and restlessness?', t: 'Heat rising in the heart', d: 'Held-in feelings have turned to heat and are rising (heart fire)' },
        { q: 'Does your heart race and do your hands sweat when you are tense?', t: 'Tension that lingers', d: 'The tension nerves stay switched on, so the heart can’t rest' }
      ],
      combos: [],
      tips: ['Turn off your phone screen an hour before bed', 'Cut down on coffee late in the afternoon', 'Breathe in for 4 seconds and slowly out for 6 seconds'],
      flags: 'chest pain or tightness, breathlessness that makes it hard to talk, or dizziness like you might faint'
    },
    spleen: {
      name: 'Spleen', short: 'The kitchen that turns food into you',
      intro: 'In Korean medicine, the spleen is <b>the kitchen that turns what you eat into energy and blood</b>. In physiology terms, it is close to digestion and absorption as a whole. It is the power you build every day by eating, so it is considered very important',
      items: [
        { q: 'Do you have little appetite, and feel sleepy and tired after meals?', t: 'Weak spleen energy', d: 'The power to turn food into energy has weakened (spleen qi deficiency)' },
        { q: 'Is your belly cold, and do you get diarrhea from cold food?', t: 'Cold spleen', d: 'The spleen’s warmth has gone out (spleen yang deficiency)' },
        { q: 'Does your body feel heavy and puffy, and worse on rainy days?', t: 'Dampness in the body', d: 'Sticky, heavy dampness has built up' },
        { q: 'Are your face or body sagging and losing firmness?', t: 'Weak holding power', d: 'The spleen governs muscles and holds things up. That power has weakened' },
        { q: 'Do you bruise easily, or do your periods run long?', t: 'Weak power to hold blood', d: 'The power that keeps blood inside the vessels has weakened' },
        { q: 'Do worries keep you awake and take away your appetite?', t: 'Worry pressing on the spleen', d: 'Too much thinking knots the spleen and wears out the heart too (heart–spleen deficiency)' }
      ],
      combos: [
        'If poor appetite comes with a cold belly, weak energy has moved on toward coldness'
      ],
      tips: ['Eat warm meals at regular times', 'Cut down on cold drinks and sweet snacks little by little', 'Take a light 10-minute walk after meals', 'Write your worries down on paper and set them aside'],
      flags: 'lots of unexplained bruising or black stools'
    },
    gallbladder: {
      name: 'Gallbladder', short: 'Stores bile and makes decisions',
      intro: 'The gallbladder <b>stores the bile the liver makes</b> and releases it when greasy food comes in. In Korean medicine it is said to govern <b>decisiveness</b>. A strong gallbladder is said to make you quick to decide and bold',
      items: [
        { q: 'Does your upper right belly feel heavy and bloated after greasy food?', t: 'Bile backing up', d: 'Bile isn’t leaving on time. Skipping meals for long and then eating a lot at once is a common reason' },
        { q: 'Do you have a bitter taste in the morning and a tight side?', t: 'Heat in the liver and gallbladder', d: 'Blocked liver and gallbladder energy has turned to heat' },
        { q: 'Are you easily startled by small things and slow to make decisions?', t: 'Weak gallbladder energy', d: 'The gallbladder, which governs decisiveness, has lost strength (gallbladder qi deficiency)' },
        { q: 'Do you often get headaches at the sides of your head near the temples?', t: 'Gallbladder channel blocked', d: 'The gallbladder channel runs from the outer eye along the side of the head down to the side of the body' },
        { q: 'Can’t you fall asleep, or do you wake often, between 11 p.m. and 1 a.m.?', t: 'Gallbladder not resting', d: '11 p.m.–1 a.m. is the gallbladder’s time' }
      ],
      combos: [
        'If it leans toward the upper belly, bitter taste and side headaches, the body is blocked',
        'If it leans toward being easily startled and sleep, the mind has weakened'
      ],
      tips: ['Don’t skip meals for long and then eat a lot at once', 'Cut down on greasy late-night snacks', 'Go to bed before 11 p.m.'],
      flags: 'severe pain in the upper right belly, fever, or yellowing of the eyes or skin'
    },
    bladder: {
      name: 'Bladder', sub: 'Bladder · Triple Burner', short: 'Collects water and lets it out',
      intro: 'The bladder <b>collects the urine the kidneys make and lets it out</b>. In Korean medicine it opens and closes with the warmth the kidneys give, so it is read together with the kidneys. The <b>Triple Burner</b>, the water pathway of the whole torso, is checked here too',
      items: [
        { q: 'Does urination sting, feel urgent and frequent, and look dark?', t: 'Heat and dampness in the bladder', d: 'Heat and dampness have moved down, so urine stings and looks dark (bladder damp-heat)' },
        { q: 'Do you feel you haven’t finished, or leak when you cough or sneeze?', t: 'Weak holding power', d: 'The kidneys’ power to hold the bladder has weakened (kidney qi not firm)' },
        { q: 'When cold, do you pass clear urine more often and wake at night?', t: 'Cold bladder', d: 'The kidneys’ warmth is weak, so the bladder has turned cold' },
        { q: 'Do you need the bathroom more often when you are tense?', t: 'Tension-sensitive bladder', d: 'The bladder reacts before it is full' },
        { q: 'Do your legs swell by afternoon, with little urine?', t: 'Body’s water pathway blocked', d: 'The torso’s water pathway (Triple Burner) is blocked, so water collects' },
        { q: 'Is your face hot while your hands, feet and lower belly are cold?', t: 'Hot above, cold below', d: 'Water and warmth aren’t circulating evenly between top and bottom' }
      ],
      combos: [
        'Dark, stinging urine leans toward heat; clear, frequent urine leans toward cold'
      ],
      tips: ['Keep your lower belly and feet warm', 'Cut down on water and coffee late in the evening', 'Don’t drink too little water (dark urine irritates the bladder)', 'Don’t hold urine for long'],
      flags: 'blood in the urine, flank/back pain with fever, or sudden worsening swelling or one swollen, painful leg'
    },
    esophagus: {
      name: "Esophagus", short: "The passage that carries food from mouth to stomach",
      intro: "The esophagus is <b>a hollow tube</b> running from the throat to the stomach. Food doesn’t just fall down: the esophageal muscles squeeze in waves (peristalsis) to push it along. A gatekeeper muscle (sphincter) at each end opens only when you swallow",
      items: [
        { q: "Does food feel stuck in your chest when you swallow?", t: "Weak downward push", d: "The wave-like squeezing (peristalsis) that pushes food down has weakened" },
        { q: "Does it feel like something is stuck in your throat, though swallowing is fine?", t: "Energy knotted in the throat", d: "A lump-in-the-throat feeling without swallowing trouble. Korean medicine reads it as blocked liver energy and phlegm knotting in the throat (plum-pit qi)" },
        { q: "Do your throat or chest feel tight when you are tense?", t: "Esophagus stiffening with tension", d: "When tension switches on, the esophageal muscles can squeeze out of rhythm and make the chest feel tight" },
        { q: "Do you tend to eat fast without chewing much?", t: "A habit that burdens the esophagus", d: "Large, under-chewed pieces are hard for the esophagus to push down" },
        { q: "Is your voice often hoarse, or do you have a dry cough?", t: "Rising acid irritating the throat", d: "When stomach contents flow back up, they can irritate not just the esophagus but also the vocal cords and airway" }
      ],
      combos: [],
      tips: ["Take small bites and chew well before swallowing", "Sit up straight while eating", "When your throat feels tight, breathe out slowly"],
      flags: "trouble swallowing even water or saliva, pain every time you swallow, unexplained weight loss, or chest pain"
    },
    cardia: {
      name: "Cardia", sub: "stomach entrance", short: "The gate that keeps stomach acid from rising",
      intro: "The cardia is <b>the entrance to the stomach</b>, where the esophagus meets it. A ring of muscle here (lower esophageal sphincter) normally stays closed so food and acid don’t flow back up. Reflux usually happens not because there is too much acid but because this gate doesn’t close properly",
      items: [
        { q: "Do you get a burning feeling behind your breastbone?", t: "Stomach contents rising back", d: "The cardia isn’t closing properly, so acid rises into the esophagus. Korean medicine says stomach energy that should go down is rising up instead" },
        { q: "Does sour or bitter fluid come up into your throat?", t: "Stomach and gallbladder energy rising", d: "Sour fluid is stomach acid; bitter fluid means bile is coming up too" },
        { q: "Does it get worse when you lie down right after eating?", t: "Weak closing power", d: "Lying down removes gravity’s help, so contents slip through the weak gate more easily" },
        { q: "Does it come up more when you overeat or wear tight clothes?", t: "High pressure in the stomach", d: "A full stomach or pressure on the belly pushes the gate open" },
        { q: "Do reflux or burping get worse with stress?", t: "Stress pressing on the stomach", d: "Blocked liver energy presses on the stomach and pushes energy upward (liver–stomach disharmony)" }
      ],
      combos: ["If it gets worse with big meals or tight clothes, pressure is the main side. Start with portion size and clothing", "If stress makes it worse, liver energy pressing on the stomach is the main side"],
      tips: ["Don’t eat within 2–3 hours of bedtime", "Don’t lie down right after eating", "Avoid overeating and tight waistbands", "If it comes up often, raise the head of your bed a little"],
      flags: "trouble swallowing, vomiting blood or black stools, unexplained weight loss, or chest pain"
    },
    duodenum: {
      name: "Duodenum", short: "Where acid is cooled and digestive juices meet",
      intro: "The duodenum is <b>the first part of the small intestine</b>, right after the stomach. Pancreatic juice neutralizes the acidic food from the stomach, and bile and pancreatic enzymes join here so real digestion begins. When the protective lining against acid weakens, sores (ulcers) form more easily",
      items: [
        { q: "Does the pit of your stomach burn when hungry and ease for a while after eating?", t: "Acid burden on an empty stomach", d: "On an empty stomach, acid irritates the duodenal lining. Food absorbs the acid, so it eases for a while" },
        { q: "Does your stomach hurt again 2–3 hours after eating?", t: "Weak protective lining", d: "Once the food moves on, acid touches the lining again" },
        { q: "Do you wake up at night with a burning stomach?", t: "Acid burden at night", d: "Waking at night from pain is a common pattern on the duodenal side" },
        { q: "Do you take painkillers often?", t: "Weakened lining protection", d: "Painkillers such as aspirin and ibuprofen weaken the protective lining of the stomach and duodenum" },
        { q: "Do you often skip meals or eat at irregular times?", t: "Irregular eating", d: "Irregular meals and stress are common reasons for strain on the duodenum" }
      ],
      combos: [],
      tips: ["Don’t skip meals; eat at regular times", "Don’t take painkillers out of habit", "Cut down on smoking and too much coffee", "When stress piles up, rest first"],
      flags: "black stools or vomiting blood, sudden very severe abdominal pain, or dizziness and paleness"
    },
    smallint: {
      name: "Small Intestine", short: "The long road that absorbs nutrients",
      intro: "The small intestine is <b>where most nutrients are absorbed</b>. It is several meters long and lined with folds and villi, so its absorbing surface is huge. In Korean medicine it separates the clear from the turbid, and as the heart’s partner, heat from the heart coming down makes urine dark and stinging",
      items: [
        { q: "Do milk or dairy products give you gas or diarrhea?", t: "Short on digestive enzymes", d: "When the small-intestine enzyme that breaks down milk sugar (lactose) is low, gas and diarrhea follow" },
        { q: "Is the area around your navel bloated with a lot of gas?", t: "Contents lingering", d: "When small-intestine contents don’t move on time, gut bacteria overgrow and cause gas and bloating" },
        { q: "Do you eat well but still can’t gain weight and lack energy?", t: "Poor absorption", d: "The power to take in what you eat has weakened" },
        { q: "Are your stools loose, bulky and very smelly?", t: "Much left unabsorbed", d: "When food passes down without being fully digested and absorbed, stools become loose, bulky and smelly" },
        { q: "Is your urine dark and stinging, with frequent mouth sores?", t: "Heart heat moving down to the small intestine", d: "The small intestine is the heart’s partner. When heart heat moves down, urine stings and the mouth gets sores" }
      ],
      combos: [],
      tips: ["If dairy bothers you, try smaller amounts", "Eat slowly and walk lightly after meals", "Cut down on cold and greasy food"],
      flags: "blood in your stool, ongoing diarrhea with fever, or unexplained weight loss"
    },
    largeint: {
      name: "Large Intestine", short: "Where water is reclaimed and stool is formed",
      intro: "The large intestine <b>reclaims water and forms stool</b> from what comes from the small intestine, storing it until it leaves. Its movement and sensation are tightly linked to the brain, so it is very sensitive to stress. In Korean medicine it is the lungs’ partner, so a blocked large intestine clouds the skin too",
      items: [
        { q: "Does your lower belly hurt and feel better after a bowel movement?", t: "Sensitive bowel", d: "Lower belly pain that rises and falls with bowel movements is a sign of a sensitive bowel" },
        { q: "Do constipation and diarrhea alternate?", t: "Bowel rhythm out of balance", d: "The bowel speeds up and slows down by turns. Korean medicine says liver energy is unsettling the bowel" },
        { q: "Are your stools hard, and do you go days without one?", t: "Dry bowel", d: "There isn’t enough moisture to move stool along (dry intestines)" },
        { q: "Is there mucus on your stool, or do you feel you haven’t finished?", t: "Heat and dampness in the bowel", d: "Sticky dampness and heat have built up in the bowel" },
        { q: "When you are tense, does your belly hurt and do you need the bathroom urgently?", t: "Bowel reacting to tension", d: "Emotions and stress commonly trigger bowel symptoms" }
      ],
      combos: ["Many checks on pain, alternating stools or tension point to a sensitive bowel; hard stools or mucus point to moisture and heat first"],
      tips: ["Drink enough water and get fiber from vegetables and fruit", "Cut down on greasy food and coffee", "Set a regular morning bathroom time", "When tense, keep your belly warm"],
      flags: "blood in your stool or black stools, fever, unexplained weight loss, or worsening abdominal pain"
    },
    rectum: {
      name: "Rectum · Anus", short: "The last stretch that holds and releases stool",
      intro: "The rectum is <b>the last chamber where stool waits</b> before it leaves, and the anus is the exit that a ring of muscle opens and closes. When pressure stays on the blood vessels in their walls, they swell into hemorrhoids; when hard stool tears the lining, a fissure forms",
      items: [
        { q: "Do you sit on the toilet a long time or strain a lot?", t: "Pressure on the anus", d: "Sitting and straining for long builds pressure in the anal blood vessels" },
        { q: "Does your anus hurt during or after a bowel movement, or is there a little blood on the paper?", t: "Damaged anal lining", d: "Hard stool can tear the lining, or swollen vessels can bleed" },
        { q: "Is there swelling or a lump around your anus?", t: "Swollen, congested vessels", d: "The anal blood vessels have swollen and blood is pooling" },
        { q: "Does your anus often itch?", t: "Dampness and heat sinking down", d: "Dampness and heat have sunk and built up below. Over-washing or harsh soap also makes itching worse" },
        { q: "Do you feel a dragging or slipping-down sensation?", t: "Weak holding power", d: "The spleen’s power to hold organs in place has weakened (sinking middle energy)" }
      ],
      combos: [],
      tips: ["Don’t sit on the toilet too long or strain hard", "Get water and fiber to keep stools soft", "A warm sitz bath can help", "Wipe gently after a bowel movement"],
      flags: "heavy bleeding or black stools, worsening pain or swelling, or fever"
    },
    pancreas: {
      name: "Pancreas", short: "Maker of digestive enzymes and insulin",
      intro: "The pancreas does two jobs. It <b>makes digestive enzymes</b> that it sends to the duodenum to break down fat, protein and carbohydrate, and it <b>makes insulin</b> to regulate blood sugar. When enzymes run short, food is under-digested and stools turn greasy; Korean medicine groups it with the spleen",
      items: [
        { q: "After greasy food, are your stools oily, floating and very smelly?", t: "Fat not fully broken down", d: "When pancreatic fat-digesting enzymes are short, fat passes straight into the stool" },
        { q: "After eating, does your upper belly stay bloated and digestion feel slow?", t: "Short on digestive enzymes", d: "There aren’t enough enzymes to break food down, so digestion lags" },
        { q: "Do you drink alcohol often?", t: "Strain building on the pancreas", d: "Alcohol is one of the most common reasons the pancreas wears out" },
        { q: "After sweets, do you suddenly get sleepy or feel your energy crash?", t: "Strain on blood sugar control", d: "Sudden rises and falls in blood sugar bring sleepiness and energy crashes. Korean medicine reads it together with a tired spleen" }
      ],
      combos: [],
      tips: ["Cut down on alcohol", "Don’t eat a lot of greasy food at once", "Eat moderate meals at regular times"],
      flags: "severe pain spreading from the upper belly to the back, more thirst and urination with weight loss, or yellowing of the eyes or skin"
    }
  },
  kidneyPairs: [
    ['Do you feel the cold more, or the heat more?', 'Cold', 'Heat'],
    ['Are your hands and feet cold, or do your palms and soles burn?', 'Cold', 'Burning'],
    ['Do you sweat in your sleep?', 'No', 'Yes'],
    ['Is your urine clear and frequent, or yellow and scant?', 'Clear and frequent', 'Yellow and scant'],
    ['Do you swell easily in the morning?', 'Swell easily', 'Don’t swell'],
    ['Do you sleep too much, or struggle to fall asleep?', 'Sleep a lot but not refreshed', 'Hard to fall asleep']
  ],
  kidneyTypes: {
    yang: { t: 'Weak boiler', d: 'The power to warm the body is weak, so you feel the cold, your hands, feet and lower belly are cold, you swell easily and urinate often at night (kidney yang deficiency)' },
    yin: { t: 'Low coolant', d: 'Cooling moisture is lacking, so you feel hot in the afternoon and evening, sweat in your sleep and don’t sleep deeply (kidney yin deficiency)' },
    both: { t: 'A mix of both', d: 'The boiler is weak and the coolant is low. Start with whichever side bothers you more' }
  }
};
