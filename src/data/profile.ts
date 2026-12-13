export const profile = {
	name: 'Kyle Addis',
	headline: 'Solutions Architect at Biosero',
	location: 'Columbus, Ohio',
	linkedin: 'https://www.linkedin.com/in/kyle-addis-87943766/',
	about: [
		'I’m a chemical engineer turned software and data specialist. For more than a decade I’ve built tools that make laboratories faster and smarter, from corrosion models and high-throughput test rigs to reaction-data applications and analytics pipelines.',
		'At MilliporeSigma I built a classification model that quadrupled lab throughput and a full-stack app chemists use to annotate reaction data. At Clariant I automated analyses that used to take days and now take minutes. Today I design lab automation solutions as a Solutions Architect at Biosero.',
	],
};

export type Role = {
	title: string;
	company: string;
	dates: string;
	location?: string;
	highlights?: string[];
};

export const experience: Role[] = [
	{
		title: 'Solutions Architect',
		company: 'Biosero',
		dates: 'May 2026 – Present',
	},
	{
		title: 'Data Analyst',
		company: 'Doximity',
		dates: 'Sep 2025 – Apr 2026',
		location: 'Remote',
		highlights: [
			'Developed a new metric for scoring NPI-to-user matching, increasing successful matches in the heuristic matching process.',
			'Analyzed email campaign data to measure short- and long-term user resurrection rates by the profile section each email referenced.',
		],
	},
	{
		title: 'Career break & relocation',
		company: 'Pune, India',
		dates: 'Jul 2024 – Jul 2025',
		highlights: [
			'Continued professional development in data analysis, automation, and embedded systems, with coursework in Python, SQL, and backend development.',
			'Picked up CAD modeling, statistical testing, GenAI, Git, C, and Linux.',
		],
	},
	{
		title: 'Senior Scientist – Software Specialist',
		company: 'MilliporeSigma',
		dates: 'Jul 2023 – Jul 2024',
		location: 'Boston, MA',
		highlights: [
			'Implemented a Python classification model to categorize AI-generated reaction pathways, optimizing batch synthesis scheduling and increasing lab throughput 4×.',
			'Built a full-stack internal app (Flask, PostgreSQL, JavaScript) for chemists to visualize, annotate, and edit reaction data.',
			'Automated extraction and analysis of HPLC results from PDF reports, identifying peak signatures across experiments.',
			'Worked with IT and lab stakeholders on data governance, security, and integration within an air-gapped research network.',
		],
	},
	{
		title: 'Automation Scientist',
		company: 'Clariant',
		dates: 'Apr 2018 – Jun 2023',
		location: 'The Woodlands, TX',
		highlights: [
			'Led time-series analysis of hydrate inhibitor performance with Power BI dashboards, cutting analysis time 98%, from several days to under 5 minutes.',
			'Co-developed an automated 8-channel capacitance system for asphaltene inhibitor testing, reducing sample size 99% and raising throughput from 5 to 200+ samples per day.',
			'Designed an iterative algorithm for pour point depressant testing that reduced testing time from a week to under 24 hours.',
			'Automated Hansen Solubility Parameter calculations, which were integral to a multimillion-euro surfactant characterization project.',
			'Built Python tools for ternary and contour visualizations of emulsion stability, and a low-cost stability metric analogous to the Turbiscan Stability Index.',
		],
	},
	{
		title: 'Corrosion Engineer',
		company: 'Clariant',
		dates: 'Sep 2014 – Apr 2018',
		location: 'The Woodlands, TX',
		highlights: [
			'Formulated and tested new corrosion inhibitor chemistries using glass cells, autoclaves, and jet impingement equipment.',
			'Developed a downhole corrosion prediction model extending de Waard with fugacity, water chemistry activities, and modern CO₂/H₂S solubility.',
			'Led a project to catalog and analyze 20+ years of historical corrosion data for new insight into inhibitor performance.',
		],
	},
	{
		title: 'Graduate Researcher',
		company: 'Institute for Corrosion and Multiphase Technology',
		dates: 'Sep 2011 – Dec 2014',
		location: 'Athens, OH',
		highlights: [
			'Researched high-pressure, high-temperature corrosion using glass cells, flow loops, and electrochemical techniques.',
			'Developed WellCORP, a downhole well tubing corrosion model, and ThermoCORP, a tool for generating Pourbaix diagrams.',
		],
	},
];

export type Project = {
	slug: 'corrode' | 'skyfire-crown' | 'little-hero-games';
	title: string;
	kind: string;
	description: string;
	tags: string[];
	url: string;
	repo: string;
};

export const projects: Project[] = [
	{
		slug: 'corrode',
		title: 'corrode',
		kind: 'web app + typescript library',
		description:
			'Estimate CO₂ and H₂S corrosion rates for carbon steel right in the browser, with polarization curves. Implements De Waard (1991, 1995), NORSOK M-506, and FREECORP 2.0 from the published papers and checks them against published results.',
		tags: ['TypeScript', 'Astro', 'Corrosion', 'Data viz'],
		url: 'https://kyleaddis.com/corrode/',
		repo: 'https://github.com/kyleaddis/corrode',
	},
	{
		slug: 'skyfire-crown',
		title: 'Skyfire Crown',
		kind: 'browser game',
		description:
			'A friendly dragon-duel game for ages 9–12. Pick a dragon from one of five elemental clans, win five Sky Trials, and become the next Dragon Queen. Plays with a keyboard or touch, and installs to an iPad home screen.',
		tags: ['JavaScript', 'Canvas', 'Game', 'iPad'],
		url: 'https://kyleaddis.com/skyfire-crown/',
		repo: 'https://github.com/kyleaddis/skyfire-crown',
	},
	{
		slug: 'little-hero-games',
		title: 'Little Heroes',
		kind: 'toddler games',
		description:
			'Three touch-first games for toddlers on iPad, including Fire Hero, a firefighter game, plus Dino Snacks and Space Rocks.',
		tags: ['JavaScript', 'Touch', 'Game', 'iPad'],
		url: 'https://kyleaddis.com/little-hero-games/',
		repo: 'https://github.com/kyleaddis/little-hero-games',
	},
];

export type Game = {
	slug: 'zoo-breakout' | 'little-heroes-3d' | 'little-hero-games' | 'captains-wheel' | 'jingle-keys' | 'little-doodles' | 'skyfire-crown' | 'animation-creator' | 'comic-studio';
	title: string;
	kind: string;
	ages: string;
	description: string;
	tags: string[];
	url: string;
	repo: string;
};

// Everything here plays in a browser: no install, no sign-in.
export const games: Game[] = [
	{
		slug: 'zoo-breakout',
		title: 'Zoo Breakout',
		kind: '3D adventure',
		ages: 'young kids',
		description:
			"Pick a fox, bunny or raccoon and find your way home across three levels: a sunny zoo, a frosty ice park and a moonlit farm. Ten animal friends help you past each obstacle, but first they challenge you to a mini-game. Hidden stars in every level.",
		tags: ['Three.js', 'WebGL', 'Keyboard, mouse or touch'],
		url: 'https://kyleaddis.com/zoo-breakout/',
		repo: 'https://github.com/kyleaddis/zoo-breakout',
	},
	{
		slug: 'little-heroes-3d',
		title: 'Little Heroes 3D',
		kind: '3D rail shooter',
		ages: 'young kids',
		description:
			'An arcade light-gun ride in 3D. Spray flames, feed hungry dinos, or blast space rocks while the vehicle drives you from stop to stop. Enemies duck behind cover, head shots score critical hits, and nobody ever loses.',
		tags: ['Three.js', 'WebGL', 'Mouse or touch'],
		url: 'https://kyleaddis.com/little-hero-games/little-heroes-3d.html',
		repo: 'https://github.com/kyleaddis/little-hero-games',
	},
	{
		slug: 'little-hero-games',
		title: 'Little Heroes',
		kind: '2D tap games',
		ages: 'toddlers',
		description:
			'Three touch-first games for toddlers on iPad: Fire Hero, a firefighter game, plus Dino Snacks and Space Rocks. Big targets, happy sounds, and no way to fail.',
		tags: ['Canvas', 'Touch', 'iPad'],
		url: 'https://kyleaddis.com/little-hero-games/',
		repo: 'https://github.com/kyleaddis/little-hero-games',
	},
	{
		slug: 'captains-wheel',
		title: "Captain's Wheel",
		kind: 'pirate ship',
		ages: 'toddlers',
		description:
			'Hold the iPad like a ship\'s wheel and turn it to steer. Dolphins, sharks, volcanoes, storms and the Kraken turn up at sea, a pirate voice calls them out, and shouting "fire!" fires the cannon.',
		tags: ['Device motion', 'Voice', 'iPad'],
		url: 'https://kyleaddis.com/pirate-wheel/',
		repo: 'https://github.com/kyleaddis/pirate-wheel',
	},
	{
		slug: 'jingle-keys',
		title: 'Jingle Keys',
		kind: 'light-up piano',
		ages: 'toddlers',
		description:
			'A Christmas piano whose keys glow in rainbow colours. Tap a song to hear it play itself while sheet music scrolls along, or turn on magic keys so any tap plays the next note.',
		tags: ['Web Audio', 'Multi-touch', 'iPad'],
		url: 'https://kyleaddis.com/piano/',
		repo: 'https://github.com/kyleaddis/piano',
	},
	{
		slug: 'little-doodles',
		title: 'Little Doodles',
		kind: 'drawing app',
		ages: 'toddlers',
		description:
			'Finger painting with big colour buttons, a rainbow brush and picture stamps. Several fingers can draw at once, and the sponge wipes the page clean.',
		tags: ['Canvas', 'Multi-touch', 'iPad'],
		url: 'https://kyleaddis.com/draw/',
		repo: 'https://github.com/kyleaddis/draw',
	},
	{
		slug: 'skyfire-crown',
		title: 'Skyfire Crown',
		kind: 'dragon duels',
		ages: 'ages 9–12',
		description:
			'Pick a dragon from one of five elemental clans, win five Sky Trials, and become the next Dragon Queen. Plays with a keyboard or touch, and installs to an iPad home screen.',
		tags: ['Canvas', 'Keyboard or touch', 'iPad'],
		url: 'https://kyleaddis.com/skyfire-crown/',
		repo: 'https://github.com/kyleaddis/skyfire-crown',
	},
	{
		slug: 'animation-creator',
		title: 'Animation Creator',
		kind: 'stop-motion studio',
		ages: 'all ages',
		description:
			'Make stop-motion movies with a webcam, or draw them. Paint a background, add foreground pieces and nudge them between frames, with an onion skin of the last shot to line up the next. Drag frames around the timeline, play it back at any speed and export a video.',
		tags: ['Webcam', 'Drawing', 'Canvas', 'MediaRecorder'],
		url: 'https://kyleaddis.com/animation_app/',
		repo: 'https://github.com/kyleaddis/animation_app',
	},
	{
		slug: 'comic-studio',
		title: 'Comic Studio',
		kind: 'comic maker',
		ages: 'ages 7–12',
		description:
			'Draw your own comic book. Pick a page of panels, draw with pen, marker, rainbow and spray tools, then add speech bubbles, sound effects like POW and BAM, and stickers. Flip through it in reading mode, or save it as a PDF comic book to print.',
		tags: ['Canvas', 'Drawing', 'Touch or mouse', 'PDF'],
		url: 'https://kyleaddis.com/comics/',
		repo: 'https://github.com/kyleaddis/comics',
	},
];

export const education = [
	{ degree: 'M.S., Chemical Engineering', school: 'Ohio University', dates: '2011 – 2014' },
	{ degree: 'B.S., Chemical Engineering', school: 'Ohio University', dates: '2006 – 2011' },
];

export const certifications = ['Professional Scrum Master I'];

export const skills = [
	'Python',
	'SQL',
	'JavaScript',
	'Flask',
	'PostgreSQL',
	'Snowflake',
	'Power BI',
	'LabVIEW',
	'Lab Automation',
	'Data Analysis',
	'Corrosion Engineering',
	'Scrum',
];
