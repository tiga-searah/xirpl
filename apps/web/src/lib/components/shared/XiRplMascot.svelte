<script lang="ts" module>
	export type MascotPose =
		| 'happy'
		| 'sleep'
		| 'search'
		| 'cozy'
		| 'cheer'
		| 'cold'
		| 'angry'
		| 'study'
		| 'rich'
		| 'cool'
		| 'proud'
		| 'idea'
		| 'wave'
		| 'code'
		| 'pray'
		| 'exercise'
		| 'music'
		| 'confused'
		| 'love'
		| 'winner'
		| 'tired';

	export type MascotTool =
		| 'broom'
		| 'mop'
		| 'bucket'
		| 'duster'
		| 'dustpan'
		| 'medal'
		| 'trophy'
		| 'camera'
		| 'megaphone'
		| 'book'
		| 'clipboard'
		| 'coin'
		| 'gear'
		| 'calendar'
		| 'target'
		| 'dumbbell'
		| 'mic'
		| 'pencil'
		| 'magnifier'
		| 'heart'
		| 'coffee'
		| 'wrench'
		| 'shield'
		| 'wallet';
</script>

<script lang="ts">
	let {
		class: className = '',
		size = 340,
		pose = 'happy',
		withLaptop = false,
		showBubble = false,
		tool = undefined,
		toolRight = undefined,
		frozen = false,
	}: {
		class?: string;
		size?: number;
		pose?: MascotPose;
		/** Laptop is the hero identity prop — only pass when wanted. */
		withLaptop?: boolean;
		/** Toggle the speech bubble dialog on the top-right. */
		showBubble?: boolean;
		/** Cleaning gear for the left hand; overrides the pose's own hand. */
		tool?: MascotTool;
		/** Prop for the right hand (mirrored grip). */
		toolRight?: MascotTool;
		/** Ice shell; implied automatically by pose="cold". */
		frozen?: boolean;
	} = $props();

	const uid = $props.id();
	function g(n: string) {
		return `${uid}-${n}`;
	}

	const stroke = '#0A2540';
	const yellow = '#FFC93C';
	const hand = $derived(`url(#${g('handShade')})`);
	const blue = $derived(`url(#${g('bodyBlue')})`);
	const inIce = $derived(frozen || pose === 'cold');

	const BUBBLE_TEXT: Record<Exclude<MascotPose, 'happy'>, string> = {
		sleep: 'zzz',
		search: '?',
		cozy: '<3',
		cheer: 'Yay',
		cold: 'brr',
		angry: 'grr',
		study: 'A+',
		rich: 'Rp',
		cool: 'ok!',
		proud: 'XP!',
		idea: '!',
		wave: 'hi!',
		code: '>_',
		pray: '...',
		exercise: 'go!',
		music: '~',
		confused: '?!',
		love: 'aww',
		winner: '#1',
		tired: 'uff',
	};

	const TILT_DEG: Record<Exclude<MascotPose, 'happy'>, number> = {
		sleep: 8,
		search: -6,
		cozy: -4,
		cheer: -5,
		cold: 3,
		angry: -5,
		study: -3,
		rich: 3,
		cool: -4,
		proud: -4,
		idea: 5,
		wave: -3,
		code: -2,
		pray: 2,
		exercise: -6,
		music: 4,
		confused: 7,
		love: -3,
		winner: -4,
		tired: 6,
	};

	const ARIA_LABEL: Record<MascotPose, string> = {
		happy: 'Maskot robot XI RPL',
		sleep: 'Maskot robot XI RPL tidur',
		search: 'Maskot robot XI RPL mencari',
		cozy: 'Maskot robot XI RPL santai',
		cheer: 'Maskot robot XI RPL bersorak',
		cold: 'Maskot robot XI RPL membeku',
		angry: 'Maskot robot XI RPL marah',
		study: 'Maskot robot XI RPL belajar',
		rich: 'Maskot robot XI RPL menabung',
		cool: 'Maskot robot XI RPL keren',
		proud: 'Maskot robot XI RPL bangga',
		idea: 'Maskot robot XI RPL punya ide',
		wave: 'Maskot robot XI RPL menyapa',
		code: 'Maskot robot XI RPL sedang ngoding',
		pray: 'Maskot robot XI RPL beribadah',
		exercise: 'Maskot robot XI RPL berolahraga',
		music: 'Maskot robot XI RPL mendengarkan musik',
		confused: 'Maskot robot XI RPL bingung',
		love: 'Maskot robot XI RPL senang',
		winner: 'Maskot robot XI RPL juara',
		tired: 'Maskot robot XI RPL kelelahan',
	};

	const bubbleText = $derived(pose === 'happy' ? '</>' : BUBBLE_TEXT[pose]);

	const tilt = $derived.by(() => {
		if (pose === 'happy' || inIce) return undefined;
		return `rotate(${TILT_DEG[pose]} 700 640)`;
	});

	const CODE_LINE_WIDTHS = [96, 130, 70, 150, 90, 120, 60, 105] as const;
	const CODE_LINE_YS = [600, 622, 644, 666, 688, 710, 732, 754] as const;
	const BROOM_BRISTLE_XS = [-26, -8, 10, 28] as const;
</script>

{#snippet renderTool(t: MascotTool)}
	{#if t === 'broom'}
		<g transform="rotate(10)">
			<rect
				x="-13"
				y="-185"
				width="26"
				height="390"
				rx="13"
				fill="#C98A4B"
				{stroke}
				stroke-width="12"
			/>
			<rect
				x="-46"
				y="196"
				width="92"
				height="40"
				rx="14"
				fill="#FFC93C"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M-42 232 h84 l16 92 h-116 Z"
				fill="#E8C77E"
				{stroke}
				stroke-width="12"
				stroke-linejoin="round"
			/>
			{#each BROOM_BRISTLE_XS as x (x)}
				<line
					x1={x}
					y1="240"
					x2={x + 5}
					y2="316"
					{stroke}
					stroke-width="7"
					stroke-linecap="round"
					opacity="0.5"
				/>
			{/each}
		</g>
	{:else if t === 'mop'}
		<g transform="rotate(12)">
			<rect
				x="-13"
				y="-185"
				width="26"
				height="382"
				rx="13"
				fill="#9AA7B8"
				{stroke}
				stroke-width="12"
			/>
			<rect
				x="-40"
				y="190"
				width="80"
				height="34"
				rx="12"
				fill="#4FB3F0"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M-52 220 q14 66 -4 104 q22 -30 26 -96 q10 70 4 104 q20 -34 20 -104 q12 66 6 100 q22 -28 24 -100 q14 62 2 98 q24 -30 22 -98 Z"
				fill="#D8DEE7"
				{stroke}
				stroke-width="11"
				stroke-linejoin="round"
			/>
		</g>
	{:else if t === 'bucket'}
		<g transform="translate(0,54)">
			<path
				d="M-60 40 a60 34 0 0 1 120 0"
				fill="none"
				{stroke}
				stroke-width="12"
				stroke-linecap="round"
			/>
			<path
				d="M-64 42 h128 l-20 138 h-88 Z"
				fill="#4FB3F0"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<path d="M-56 58 h112 l-5 34 h-102 Z" fill="#BFE6FF" opacity="0.75" />
		</g>
	{:else if t === 'duster'}
		<g transform="rotate(-14)">
			<rect
				x="-12"
				y="-40"
				width="24"
				height="196"
				rx="12"
				fill="#C98A4B"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M0 -46 q-86 -22 -104 -104 q64 6 104 62 q40 -56 104 -62 q-18 82 -104 104 Z"
				fill="#FF8FB1"
				{stroke}
				stroke-width="12"
				stroke-linejoin="round"
			/>
			<path
				d="M0 -46 v-92"
				{stroke}
				stroke-width="9"
				stroke-linecap="round"
				opacity="0.55"
			/>
		</g>
	{:else if t === 'dustpan'}
		<g transform="rotate(16)">
			<rect
				x="-13"
				y="-150"
				width="26"
				height="270"
				rx="13"
				fill="#5B6675"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M-78 118 h156 l-16 104 h-124 Z"
				fill="#FF8A4C"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<path
				d="M-64 214 h128"
				{stroke}
				stroke-width="11"
				stroke-linecap="round"
				opacity="0.5"
			/>
		</g>
	{:else if t === 'medal'}
		<g transform="rotate(8)">
			<path
				d="M-34 -8 l-26 96 l34 26 l30 -96 Z"
				fill="#FF7043"
				{stroke}
				stroke-width="11"
				stroke-linejoin="round"
			/>
			<path
				d="M34 -8 l26 96 l-34 26 l-30 -96 Z"
				fill="#4FB3F0"
				{stroke}
				stroke-width="11"
				stroke-linejoin="round"
			/>
			<circle
				cx="0"
				cy="176"
				r="66"
				fill="#FFC93C"
				{stroke}
				stroke-width="13"
			/>
			<path
				d="M-22 168 l14 18 l30 -36"
				fill="none"
				{stroke}
				stroke-width="12"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="-20"
				cy="150"
				rx="16"
				ry="10"
				fill="#FFF6D8"
				opacity="0.8"
				transform="rotate(-24 -20 150)"
			/>
		</g>
	{:else if t === 'trophy'}
		<g transform="rotate(6)">
			<path
				d="M-62 -120 h124 l-14 118 a50 50 0 0 1 -96 0 Z"
				fill="#FFC93C"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<path
				d="M-62 -96 h-34 a30 30 0 0 0 30 56"
				fill="none"
				{stroke}
				stroke-width="13"
				stroke-linecap="round"
			/>
			<path
				d="M62 -96 h34 a30 30 0 0 1 -30 56"
				fill="none"
				{stroke}
				stroke-width="13"
				stroke-linecap="round"
			/>
			<rect
				x="-14"
				y="-2"
				width="28"
				height="60"
				fill="#E8A80C"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M-56 58 h112 l10 52 h-132 Z"
				fill="#E8A80C"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<path
				d="M-26 -78 l16 20 l34 -40"
				fill="none"
				{stroke}
				stroke-width="12"
				stroke-linecap="round"
				stroke-linejoin="round"
				opacity="0.55"
			/>
		</g>
	{:else if t === 'camera'}
		<g transform="translate(-26,-106) rotate(-10) scale(1.08)">
			<rect
				x="-34"
				y="-84"
				width="68"
				height="28"
				rx="10"
				fill="#4FB3F0"
				{stroke}
				stroke-width="12"
			/>
			<rect
				x="-86"
				y="-60"
				width="172"
				height="120"
				rx="26"
				fill="#3FA9F5"
				{stroke}
				stroke-width="13"
			/>
			<circle
				cx="0"
				cy="0"
				r="40"
				fill={stroke}
				stroke="#FFC93C"
				stroke-width="11"
			/>
			<circle cx="-12" cy="-12" r="11" fill="#BFE6FF" opacity="0.85" />
			<circle cx="56" cy="-34" r="10" fill="#FFC93C" />
		</g>
	{:else if t === 'megaphone'}
		<g transform="translate(-28,-112) rotate(-14) scale(1.08)">
			<rect
				x="-14"
				y="26"
				width="28"
				height="78"
				rx="12"
				fill="#1E88E5"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M-58 -24 L42 -82 L42 66 L-58 14 Z"
				fill="#FF7043"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<rect
				x="-80"
				y="-24"
				width="34"
				height="38"
				rx="10"
				fill="#FFC93C"
				{stroke}
				stroke-width="11"
			/>
			<path
				d="M68 -36 q18 28 0 56 M92 -56 q28 48 0 96"
				fill="none"
				stroke="#FFC93C"
				stroke-width="10"
				stroke-linecap="round"
			/>
		</g>
	{:else if t === 'book'}
		<g transform="translate(-22,-116) rotate(-8) scale(1.05)">
			<rect
				x="-64"
				y="-84"
				width="128"
				height="168"
				rx="18"
				fill="#1E88E5"
				{stroke}
				stroke-width="13"
			/>
			<rect
				x="-44"
				y="-84"
				width="18"
				height="168"
				fill="#0E5DAE"
				opacity="0.65"
			/>
			<rect x="-12" y="-50" width="56" height="18" rx="7" fill="#FFC93C" />
			<rect x="-12" y="-20" width="42" height="12" rx="6" fill="#BFE6FF" />
			<path
				d="M28 84 v-44 l16 14 l16 -14 v44"
				fill="#FF5C8A"
				{stroke}
				stroke-width="8"
				stroke-linejoin="round"
			/>
		</g>
	{:else if t === 'clipboard'}
		<g transform="translate(-24,-118) rotate(-8) scale(1.05)">
			<rect
				x="-66"
				y="-82"
				width="132"
				height="168"
				rx="20"
				fill="#C98A4B"
				{stroke}
				stroke-width="13"
			/>
			<rect
				x="-50"
				y="-56"
				width="100"
				height="126"
				rx="10"
				fill="#FFFFFF"
				{stroke}
				stroke-width="9"
			/>
			<rect
				x="-30"
				y="-96"
				width="60"
				height="30"
				rx="10"
				fill="#FFC93C"
				{stroke}
				stroke-width="10"
			/>
			<path
				d="M-30 -24 l10 10 l18 -20"
				fill="none"
				stroke="#22C55E"
				stroke-width="9"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<line
				x1="6"
				y1="-22"
				x2="34"
				y2="-22"
				stroke="#94A3B8"
				stroke-width="9"
				stroke-linecap="round"
			/>
			<path
				d="M-30 16 l10 10 l18 -20"
				fill="none"
				stroke="#22C55E"
				stroke-width="9"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<line
				x1="6"
				y1="18"
				x2="34"
				y2="18"
				stroke="#94A3B8"
				stroke-width="9"
				stroke-linecap="round"
			/>
		</g>
	{:else if t === 'coin'}
		<g transform="translate(-24,-112) scale(1.08)">
			<circle cx="0" cy="0" r="72" fill="#FFC93C" {stroke} stroke-width="13" />
			<circle
				cx="0"
				cy="0"
				r="50"
				fill="#F5A400"
				stroke="#FFE59A"
				stroke-width="7"
			/>
			<text
				x="0"
				y="3"
				text-anchor="middle"
				dominant-baseline="central"
				font-family="Arial, Helvetica, sans-serif"
				font-weight="800"
				font-size="44"
				fill={stroke}
			>
				Rp
			</text>
		</g>
	{:else if t === 'gear'}
		<g transform="translate(-24,-96) scale(1.05)">
			<path
				d="M-16 -78 h32 l8 24 l22 10 l22 -12 l22 22 l-12 22 l10 22 l24 8 v32 l-24 8 l-10 22 l12 22 l-22 22 l-22 -12 l-22 10 l-8 24 h-32 l-8 -24 l-22 -10 l-22 12 l-22 -22 l12 -22 l-10 -22 l-24 -8 v-32 l24 -8 l10 -22 l-12 -22 l22 -22 l22 12 l22 -10 Z"
				fill="#9AA7B8"
				{stroke}
				stroke-width="11"
				stroke-linejoin="round"
			/>
			<circle cx="0" cy="0" r="28" fill="#4FB3F0" {stroke} stroke-width="11" />
		</g>
	{:else if t === 'calendar'}
		<g transform="translate(-24,-112) rotate(-6) scale(1.06)">
			<rect
				x="-68"
				y="-66"
				width="136"
				height="136"
				rx="22"
				fill="#FFFFFF"
				{stroke}
				stroke-width="13"
			/>
			<path
				d="M-68 -24 v-20 a22 22 0 0 1 22 -22 h92 a22 22 0 0 1 22 22 v20 Z"
				fill="#FF7043"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<rect
				x="-38"
				y="-84"
				width="16"
				height="32"
				rx="8"
				fill="#FFC93C"
				{stroke}
				stroke-width="8"
			/>
			<rect
				x="22"
				y="-84"
				width="16"
				height="32"
				rx="8"
				fill="#FFC93C"
				{stroke}
				stroke-width="8"
			/>
			<circle cx="-26" cy="14" r="10" fill="#4FB3F0" />
			<circle cx="0" cy="14" r="10" fill="#4FB3F0" />
			<circle cx="26" cy="14" r="10" fill="#FFC93C" />
			<circle cx="-26" cy="42" r="10" fill="#4FB3F0" />
			<circle cx="0" cy="42" r="10" fill="#4CD671" />
		</g>
	{:else if t === 'target'}
		<g transform="translate(-24,-114) scale(1.08)">
			<circle cx="0" cy="0" r="72" fill="#EF4444" {stroke} stroke-width="13" />
			<circle cx="0" cy="0" r="46" fill="#FFFFFF" />
			<circle cx="0" cy="0" r="22" fill="#EF4444" />
			<line
				x1="0"
				y1="0"
				x2="66"
				y2="-66"
				stroke={yellow}
				stroke-width="12"
				stroke-linecap="round"
			/>
			<circle cx="0" cy="0" r="8" fill={stroke} />
		</g>
	{:else if t === 'dumbbell'}
		<g transform="translate(-24,-80) rotate(-24) scale(1.05)">
			<rect
				x="-68"
				y="-14"
				width="136"
				height="28"
				rx="10"
				fill="#94A3B8"
				{stroke}
				stroke-width="11"
			/>
			<rect
				x="-96"
				y="-54"
				width="38"
				height="108"
				rx="14"
				fill="#334155"
				{stroke}
				stroke-width="12"
			/>
			<rect
				x="58"
				y="-54"
				width="38"
				height="108"
				rx="14"
				fill="#334155"
				{stroke}
				stroke-width="12"
			/>
			<rect
				x="-74"
				y="-40"
				width="10"
				height="80"
				rx="4"
				fill="#64748B"
				opacity="0.7"
			/>
			<rect
				x="64"
				y="-40"
				width="10"
				height="80"
				rx="4"
				fill="#64748B"
				opacity="0.7"
			/>
		</g>
	{:else if t === 'mic'}
		<g transform="translate(-24,-104) rotate(-14) scale(1.08)">
			<rect
				x="-14"
				y="10"
				width="28"
				height="112"
				rx="12"
				fill="#334155"
				{stroke}
				stroke-width="12"
			/>
			<circle
				cx="0"
				cy="-24"
				r="46"
				fill="#9AA7B8"
				{stroke}
				stroke-width="13"
			/>
			<line
				x1="-38"
				y1="-24"
				x2="38"
				y2="-24"
				{stroke}
				stroke-width="8"
				stroke-linecap="round"
			/>
			<line
				x1="-30"
				y1="-44"
				x2="30"
				y2="-44"
				{stroke}
				stroke-width="6"
				opacity="0.55"
			/>
			<line
				x1="-30"
				y1="-4"
				x2="30"
				y2="-4"
				{stroke}
				stroke-width="6"
				opacity="0.55"
			/>
			<rect x="-18" y="34" width="36" height="16" rx="6" fill={yellow} />
		</g>
	{:else if t === 'pencil'}
		<g transform="translate(-26,-110) rotate(-32) scale(1.06)">
			<rect
				x="-22"
				y="-116"
				width="44"
				height="182"
				rx="8"
				fill="#FFC93C"
				{stroke}
				stroke-width="12"
			/>
			<rect
				x="-22"
				y="-144"
				width="44"
				height="34"
				rx="10"
				fill="#FF8FB1"
				{stroke}
				stroke-width="11"
			/>
			<rect x="-22" y="-116" width="44" height="18" fill="#CBD5E1" />
			<path
				d="M-22 66 L0 118 L22 66 Z"
				fill="#F3D6A4"
				{stroke}
				stroke-width="12"
				stroke-linejoin="round"
			/>
			<path d="M-8 96 L0 118 L8 96 Z" fill={stroke} />
		</g>
	{:else if t === 'magnifier'}
		<g transform="translate(-24,-108) rotate(-18) scale(1.06)">
			<rect
				x="-12"
				y="44"
				width="24"
				height="96"
				rx="12"
				fill="#C98A4B"
				{stroke}
				stroke-width="12"
			/>
			<circle
				cx="0"
				cy="-18"
				r="62"
				fill="#BFE6FF"
				fill-opacity="0.65"
				{stroke}
				stroke-width="14"
			/>
			<path
				d="M-26 -42 a34 34 0 0 1 28 -10"
				fill="none"
				stroke="#FFFFFF"
				stroke-width="10"
				stroke-linecap="round"
			/>
		</g>
	{:else if t === 'heart'}
		<g transform="translate(-20,-104) scale(1.1)">
			<path
				d="M0 54 C-22 36 -74 -6 -74 -40 a38 38 0 0 1 74 -12 a38 38 0 0 1 74 12 C74 -6 22 36 0 54 Z"
				fill="#FF5C8A"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="-30"
				cy="-42"
				rx="14"
				ry="9"
				fill="#FFD1DF"
				transform="rotate(-24 -30 -42)"
			/>
		</g>
	{:else if t === 'coffee'}
		<g transform="translate(-20,-96) scale(1.06)">
			<path
				d="M52 -24 a28 30 0 0 1 0 60"
				fill="none"
				{stroke}
				stroke-width="13"
				stroke-linecap="round"
			/>
			<path
				d="M-56 -48 h112 v84 a36 36 0 0 1 -36 36 h-40 a36 36 0 0 1 -36 -36 Z"
				fill="#FFFFFF"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<rect x="-46" y="-36" width="92" height="18" rx="8" fill="#8B5A2B" />
			<path
				d="M-22 -68 q-10 -20 0 -36 M8 -68 q-10 -20 0 -36 M32 -66 q-8 -16 0 -30"
				fill="none"
				stroke="#94A3B8"
				stroke-width="9"
				stroke-linecap="round"
				opacity="0.7"
			/>
		</g>
	{:else if t === 'wrench'}
		<g transform="translate(-24,-104) rotate(-30) scale(1.05)">
			<rect
				x="-18"
				y="-40"
				width="36"
				height="176"
				rx="16"
				fill="#9AA7B8"
				{stroke}
				stroke-width="12"
			/>
			<path
				d="M-38 -116 a48 48 0 0 1 76 0 l-24 28 l-28 0 Z"
				fill="#9AA7B8"
				{stroke}
				stroke-width="12"
				stroke-linejoin="round"
			/>
			<circle cx="0" cy="-76" r="16" fill="#4FB3F0" {stroke} stroke-width="8" />
			<circle cx="0" cy="112" r="12" fill={stroke} opacity="0.25" />
		</g>
	{:else if t === 'shield'}
		<g transform="translate(-22,-102) scale(1.05)">
			<path
				d="M0 -84 L68 -56 v56 c0 50 -28 84 -68 104 c-40 -20 -68 -54 -68 -104 v-56 Z"
				fill="#38BDF8"
				{stroke}
				stroke-width="13"
				stroke-linejoin="round"
			/>
			<path
				d="M0 -62 L46 -42 v42 c0 36 -18 62 -46 78 Z"
				fill="#7DD3FC"
				opacity="0.45"
			/>
			<path
				d="M-24 0 l16 18 l34 -36"
				fill="none"
				stroke="#FFFFFF"
				stroke-width="14"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</g>
	{:else if t === 'wallet'}
		<g transform="translate(-24,-106) rotate(-10) scale(1.06)">
			<!-- Peeking Rupiah banknotes -->
			<rect
				x="-54"
				y="-84"
				width="86"
				height="52"
				rx="8"
				fill="#22C55E"
				{stroke}
				stroke-width="11"
				transform="rotate(-8 -11 -58)"
			/>
			<rect
				x="-22"
				y="-78"
				width="84"
				height="52"
				rx="8"
				fill="#4CD671"
				{stroke}
				stroke-width="11"
				transform="rotate(5 20 -52)"
			/>
			<circle
				cx="22"
				cy="-58"
				r="11"
				fill="#BBF7D0"
				opacity="0.85"
				transform="rotate(5 20 -52)"
			/>
			<!-- Wallet body -->
			<rect
				x="-78"
				y="-44"
				width="156"
				height="108"
				rx="22"
				fill="#9C6234"
				{stroke}
				stroke-width="13"
			/>
			<path
				d="M-78 -22 a22 22 0 0 1 22 -22 h112 a22 22 0 0 1 22 22 v4 H-78 Z"
				fill="#C2814B"
			/>
			<!-- Subtle stitching -->
			<rect
				x="-64"
				y="-30"
				width="128"
				height="80"
				rx="14"
				fill="none"
				stroke="#F5D5B2"
				stroke-width="4"
				stroke-dasharray="10 8"
				opacity="0.55"
			/>
			<!-- Rp label -->
			<text
				x="-26"
				y="14"
				text-anchor="middle"
				dominant-baseline="central"
				font-family="Arial, Helvetica, sans-serif"
				font-weight="800"
				font-size="34"
				fill="#FFE59A"
				opacity="0.92"
			>
				Rp
			</text>
			<!-- Clasp strap -->
			<rect
				x="22"
				y="-12"
				width="64"
				height="44"
				rx="14"
				fill="#7C4B24"
				{stroke}
				stroke-width="11"
			/>
			<circle cx="42" cy="10" r="10" fill={yellow} {stroke} stroke-width="6" />
		</g>
	{/if}
{/snippet}

<svg
	class={className}
	width={size}
	height={(size * 1180) / 1320}
	viewBox="0 0 1320 1180"
	xmlns="http://www.w3.org/2000/svg"
	role="img"
	aria-label={inIce ? ARIA_LABEL.cold : ARIA_LABEL[pose]}
>
	<defs>
		<linearGradient id={g('bodyBlue')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#3FA9F5" />
			<stop offset="55%" stop-color="#1E88E5" />
			<stop offset="100%" stop-color="#106BC4" />
		</linearGradient>
		<linearGradient id={g('bodySide')} x1="0" y1="0" x2="1" y2="0">
			<stop offset="0%" stop-color="#0E5DAE" />
			<stop offset="100%" stop-color="#0A4990" />
		</linearGradient>
		<linearGradient id={g('topBar')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#5CBBFA" />
			<stop offset="100%" stop-color="#2E9BF0" />
		</linearGradient>
		<linearGradient id={g('yellowBall')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#FFE59A" />
			<stop offset="45%" stop-color="#FFC93C" />
			<stop offset="100%" stop-color="#F5A400" />
		</linearGradient>
		<linearGradient id={g('yellowPill')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#FFD966" />
			<stop offset="100%" stop-color="#F7A800" />
		</linearGradient>
		<linearGradient id={g('bubbleYellow')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#FFE083" />
			<stop offset="100%" stop-color="#F8AC0E" />
		</linearGradient>
		<linearGradient id={g('screenGrad')} x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#132A44" />
			<stop offset="100%" stop-color="#081522" />
		</linearGradient>
		<linearGradient id={g('footGrad')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#123B66" />
			<stop offset="100%" stop-color="#081D38" />
		</linearGradient>
		<linearGradient id={g('laptopGrad')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#3C4A6B" />
			<stop offset="100%" stop-color="#232E48" />
		</linearGradient>
		<linearGradient id={g('laptopBase')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#28324E" />
			<stop offset="100%" stop-color="#181F33" />
		</linearGradient>
		<radialGradient id={g('handShade')} cx="35%" cy="30%" r="75%">
			<stop offset="0%" stop-color="#FFFFFF" />
			<stop offset="100%" stop-color="#D9E6F2" />
		</radialGradient>
		{#if inIce}
			<linearGradient id={g('ice')} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0%" stop-color="#E0F7FF" stop-opacity="0.82" />
				<stop offset="48%" stop-color="#7DD3FC" stop-opacity="0.34" />
				<stop offset="100%" stop-color="#2563EB" stop-opacity="0.58" />
			</linearGradient>
		{/if}
	</defs>

	<!-- Grounded floor shadow directly under the feet -->
	<ellipse cx="714" cy="1084" rx="248" ry="24" fill="#0A2540" opacity="0.11" />

	<!-- Body core tilts per pose; bubble stays upright so it never clips. -->
	<g transform={tilt}>
		<!-- FEET (drawn behind chassis so leg struts attach seamlessly inside body) -->
		<g>
			<!-- Left leg + foot -->
			<rect
				x="548"
				y="920"
				width="92"
				height="94"
				rx="24"
				fill="#0D3E70"
				stroke="#061428"
				stroke-width="10"
			/>
			<rect
				x="512"
				y="996"
				width="164"
				height="84"
				rx="42"
				fill={`url(#${g('footGrad')})`}
				stroke="#061428"
				stroke-width="12"
			/>
			<rect
				x="538"
				y="1014"
				width="76"
				height="16"
				rx="8"
				fill="#2D6AA0"
				opacity="0.4"
			/>
			<!-- Right leg + foot -->
			<rect
				x="788"
				y="920"
				width="92"
				height="94"
				rx="24"
				fill="#0D3E70"
				stroke="#061428"
				stroke-width="10"
			/>
			<rect
				x="752"
				y="996"
				width="164"
				height="84"
				rx="42"
				fill={`url(#${g('footGrad')})`}
				stroke="#061428"
				stroke-width="12"
			/>
			<rect
				x="778"
				y="1014"
				width="76"
				height="16"
				rx="8"
				fill="#2D6AA0"
				opacity="0.4"
			/>
		</g>

		<!-- ANTENNA -->
		<g transform="translate(0,55)">
			<path
				d="M472 300 q10 -95 55 -150"
				fill="none"
				{stroke}
				stroke-width="20"
				stroke-linecap="round"
			/>
			<path
				d="M478 296 q8 -85 50 -136"
				fill="none"
				stroke="#1E88E5"
				stroke-width="9"
				stroke-linecap="round"
				opacity="0.55"
			/>
			<circle
				cx="537"
				cy="128"
				r="52"
				fill={`url(#${g('yellowBall')})`}
				{stroke}
				stroke-width="14"
			/>
			<ellipse
				cx="519"
				cy="108"
				rx="15"
				ry="11"
				fill="#FFF6D8"
				opacity="0.85"
			/>
		</g>

		<!-- BODY (side / depth slab first) -->
		<rect
			x="440"
			y="345"
			width="605"
			height="620"
			rx="70"
			fill={`url(#${g('bodySide')})`}
		/>
		<rect
			x="990"
			y="345"
			width="55"
			height="620"
			rx="26"
			fill="#083868"
			opacity="0.5"
		/>

		<!-- BODY (front face) -->
		<rect
			x="400"
			y="330"
			width="605"
			height="600"
			rx="70"
			fill={blue}
			{stroke}
			stroke-width="16"
		/>
		<rect
			x="955"
			y="345"
			width="14"
			height="565"
			rx="6"
			fill="#7FD4FF"
			opacity="0.55"
		/>

		<path
			d="M420 350 q280 -40 565 0 q10 60 -6 110 q-280 -34 -560 0 q-14 -55 1 -110 Z"
			fill="#FFFFFF"
			opacity="0.08"
		/>

		<!-- TOP LOGO ROW -->
		<g transform="translate(455,405)">
			<ellipse
				cx="55"
				cy="45"
				rx="80"
				ry="30"
				fill="none"
				stroke={yellow}
				stroke-width="9"
				transform="rotate(-20 55 45)"
			/>
			<circle cx="52" cy="45" r="36" fill={stroke} />
			<circle
				cx="52"
				cy="45"
				r="36"
				fill="none"
				stroke="#0F3F6E"
				stroke-width="4"
			/>
			<text
				x="52"
				y="46"
				text-anchor="middle"
				dominant-baseline="central"
				font-family="ui-monospace, Menlo, monospace"
				font-weight="700"
				font-size="24"
				fill={yellow}
			>
				&lt;/&gt;
			</text>
		</g>

		<text
			x="660"
			y="470"
			font-family="Arial, Helvetica, sans-serif"
			font-weight="600"
			font-size="74"
			fill="#FFFFFF"
			letter-spacing="1"
		>
			XI
		</text>
		<text
			x="770"
			y="470"
			font-family="Arial, Helvetica, sans-serif"
			font-weight="600"
			font-size="74"
			fill={yellow}
			letter-spacing="1"
		>
			RPL
		</text>
		<text
			x="953"
			y="460"
			font-family="Arial, Helvetica, sans-serif"
			font-weight="600"
			font-size="46"
			fill={yellow}
			opacity="0.9"
		>
			//
		</text>

		<rect
			x="450"
			y="500"
			width="700"
			height="7"
			rx="3.5"
			fill="#8FD0FF"
			opacity="0.55"
		/>

		<!-- SCREEN -->
		<rect
			x="450"
			y="545"
			width="600"
			height="330"
			rx="34"
			fill="#BEE3FF"
			opacity="0.5"
		/>
		<rect
			x="462"
			y="557"
			width="576"
			height="306"
			rx="28"
			fill={`url(#${g('screenGrad')})`}
			stroke="#08182A"
			stroke-width="8"
		/>

		<!-- code lines left column -->
		<rect x="497" y="600" width="6" height="34" rx="3" fill="#3DBE6C" />
		<rect x="497" y="642" width="6" height="34" rx="3" fill="#F5A623" />
		<rect x="497" y="684" width="6" height="34" rx="3" fill="#3DA6F5" />
		<rect x="497" y="726" width="6" height="34" rx="3" fill="#3DBE6C" />
		{#each CODE_LINE_YS as y, i (y)}
			<rect
				x="520"
				y={y + 4}
				width={CODE_LINE_WIDTHS[i]}
				height="9"
				rx="4.5"
				fill="#3E5C7A"
				opacity="0.85"
			/>
		{/each}

		<!-- face: pose-dependent -->
		{#if pose === 'sleep'}
			<g>
				<path
					d="M712 716 q38 26 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M808 716 q38 26 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<ellipse
					cx="780"
					cy="768"
					rx="16"
					ry="10"
					fill={yellow}
					{stroke}
					stroke-width="7"
				/>
			</g>
		{:else if pose === 'search'}
			<g>
				<circle
					cx="752"
					cy="726"
					r="17"
					fill="none"
					stroke={yellow}
					stroke-width="15"
				/>
				<circle
					cx="838"
					cy="726"
					r="17"
					fill="none"
					stroke={yellow}
					stroke-width="15"
				/>
				<path
					d="M742 768 q15 -12 30 0 q15 12 30 0"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</g>
		{:else if pose === 'cozy'}
			<g>
				<path
					d="M712 722 q38 -26 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M808 722 q38 -26 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M722 762 q28 22 58 0"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'cheer'}
			<g>
				<path
					d="M712 690 q38 32 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M808 690 q38 32 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M748 758 q32 30 64 0"
					fill="none"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'cold'}
			<g>
				<path
					d="M712 716 l38 -22 l38 22"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<path
					d="M808 716 l38 -22 l38 22"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<path
					d="M744 762 l17 -14 l17 14 l17 -14 l17 14"
					fill="none"
					stroke={yellow}
					stroke-width="13"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</g>
		{:else if pose === 'angry'}
			<g>
				<path
					d="M704 692 l88 30"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M896 692 l-88 30"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<circle cx="750" cy="744" r="13" fill={yellow} />
				<circle cx="850" cy="744" r="13" fill={yellow} />
				<rect x="744" y="766" width="68" height="26" rx="9" fill={yellow} />
				<path
					d="M767 768 v22 M790 768 v22 M813 768 v22"
					stroke="#081522"
					stroke-width="6"
				/>
			</g>
		{:else if pose === 'study'}
			<g>
				<circle cx="750" cy="716" r="16" fill={yellow} />
				<circle cx="842" cy="716" r="16" fill={yellow} />
				<line
					x1="726"
					y1="686"
					x2="774"
					y2="692"
					stroke={yellow}
					stroke-width="11"
					stroke-linecap="round"
				/>
				<line
					x1="866"
					y1="686"
					x2="818"
					y2="692"
					stroke={yellow}
					stroke-width="11"
					stroke-linecap="round"
				/>
				<line
					x1="762"
					y1="766"
					x2="830"
					y2="766"
					stroke={yellow}
					stroke-width="13"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'rich'}
			<g>
				<text
					x="750"
					y="724"
					text-anchor="middle"
					dominant-baseline="central"
					font-family="ui-monospace, Menlo, monospace"
					font-weight="900"
					font-size="66"
					fill={yellow}
				>
					$
				</text>
				<text
					x="844"
					y="724"
					text-anchor="middle"
					dominant-baseline="central"
					font-family="ui-monospace, Menlo, monospace"
					font-weight="900"
					font-size="66"
					fill={yellow}
				>
					$
				</text>
				<path
					d="M748 762 q48 34 96 0"
					fill="none"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'cool'}
			<g>
				<rect x="706" y="688" width="86" height="46" rx="12" fill={yellow} />
				<rect x="814" y="688" width="86" height="46" rx="12" fill={yellow} />
				<line
					x1="792"
					y1="704"
					x2="814"
					y2="704"
					stroke={yellow}
					stroke-width="12"
				/>
				<line
					x1="726"
					y1="704"
					x2="754"
					y2="704"
					stroke="#081522"
					stroke-width="8"
					stroke-linecap="round"
					opacity="0.45"
				/>
				<line
					x1="834"
					y1="704"
					x2="862"
					y2="704"
					stroke="#081522"
					stroke-width="8"
					stroke-linecap="round"
					opacity="0.45"
				/>
				<path
					d="M756 766 q38 18 76 -6"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'proud'}
			<g>
				<path
					d="M750 680 l10 24 l26 2 l-20 17 l6 25 l-22 -14 l-22 14 l6 -25 l-20 -17 l26 -2 Z"
					fill={yellow}
				/>
				<path
					d="M846 680 l10 24 l26 2 l-20 17 l6 25 l-22 -14 l-22 14 l6 -25 l-20 -17 l26 -2 Z"
					fill={yellow}
				/>
				<path
					d="M744 762 q54 36 108 0"
					fill="none"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'idea'}
			<g>
				<circle cx="750" cy="712" r="20" fill={yellow} />
				<circle cx="844" cy="712" r="20" fill={yellow} />
				<circle cx="744" cy="706" r="7" fill="#081522" />
				<circle cx="838" cy="706" r="7" fill="#081522" />
				<ellipse cx="797" cy="770" rx="18" ry="15" fill={yellow} />
			</g>
		{:else if pose === 'wave'}
			<g>
				<path
					d="M712 720 q38 -26 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<circle cx="846" cy="712" r="18" fill={yellow} />
				<path
					d="M742 758 q54 32 108 0"
					fill="none"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'code'}
			<g>
				<path
					d="M726 694 l-24 24 l24 24"
					fill="none"
					stroke="#4CD671"
					stroke-width="15"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<path
					d="M760 694 l24 24 l-24 24"
					fill="none"
					stroke="#4CD671"
					stroke-width="15"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<line
					x1="812"
					y1="742"
					x2="862"
					y2="742"
					stroke="#4CD671"
					stroke-width="15"
					stroke-linecap="round"
				/>
				<path
					d="M744 770 q50 18 100 0"
					fill="none"
					stroke={yellow}
					stroke-width="12"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'pray'}
			<g>
				<path
					d="M712 716 q38 22 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
				<path
					d="M808 716 q38 22 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
				<path
					d="M762 760 q36 24 72 0"
					fill="none"
					stroke={yellow}
					stroke-width="13"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'exercise'}
			<g>
				<rect x="700" y="654" width="204" height="22" rx="11" fill="#FF7043" />
				<path
					d="M720 696 l50 18"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
				<path
					d="M880 696 l-50 18"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
				<circle cx="750" cy="730" r="14" fill={yellow} />
				<circle cx="848" cy="730" r="14" fill={yellow} />
				<path
					d="M746 764 q52 28 104 0"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
				<path d="M920 682 q16 26 0 42 q-16 -16 0 -42 Z" fill="#7DD3FC" />
			</g>
		{:else if pose === 'music'}
			<g>
				<path
					d="M712 722 q38 -24 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M808 722 q38 -24 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<ellipse cx="798" cy="768" rx="16" ry="12" fill={yellow} />
				<path
					d="M902 686 v-44 l28 -8 v40"
					fill="none"
					stroke="#7FD4FF"
					stroke-width="8"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<circle cx="894" cy="688" r="9" fill="#7FD4FF" />
				<circle cx="922" cy="676" r="9" fill="#7FD4FF" />
			</g>
		{:else if pose === 'confused'}
			<g>
				<circle cx="748" cy="716" r="22" fill={yellow} />
				<circle cx="752" cy="716" r="8" fill="#081522" />
				<circle cx="844" cy="726" r="14" fill={yellow} />
				<circle cx="844" cy="726" r="5" fill="#081522" />
				<path
					d="M744 772 q16 -14 32 0 q16 14 32 0 q16 -14 32 0"
					fill="none"
					stroke={yellow}
					stroke-width="13"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'love'}
			<g>
				<path
					d="M750 738 c-12 -10 -34 -28 -34 -42 a16 16 0 0 1 34 -6 a16 16 0 0 1 34 6 c0 14 -22 32 -34 42 Z"
					fill="#FF5C8A"
				/>
				<path
					d="M846 738 c-12 -10 -34 -28 -34 -42 a16 16 0 0 1 34 -6 a16 16 0 0 1 34 6 c0 14 -22 32 -34 42 Z"
					fill="#FF5C8A"
				/>
				<path
					d="M750 762 q48 32 96 0"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
				<ellipse
					cx="708"
					cy="756"
					rx="18"
					ry="10"
					fill="#FF8FB1"
					opacity="0.55"
				/>
				<ellipse
					cx="890"
					cy="756"
					rx="18"
					ry="10"
					fill="#FF8FB1"
					opacity="0.55"
				/>
			</g>
		{:else if pose === 'winner'}
			<g>
				<path
					d="M748 680 l10 22 l24 2 l-18 16 l6 24 l-22 -14 l-22 14 l6 -24 l-18 -16 l24 -2 Z"
					fill={yellow}
				/>
				<path
					d="M848 680 l10 22 l24 2 l-18 16 l6 24 l-22 -14 l-22 14 l6 -24 l-18 -16 l24 -2 Z"
					fill={yellow}
				/>
				<path
					d="M742 758 q56 38 112 0"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
			</g>
		{:else if pose === 'tired'}
			<g>
				<path
					d="M716 710 h66"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
				<path
					d="M812 710 h66"
					stroke={yellow}
					stroke-width="15"
					stroke-linecap="round"
				/>
				<path
					d="M724 734 q24 10 48 0"
					fill="none"
					stroke="#64748B"
					stroke-width="7"
					stroke-linecap="round"
				/>
				<path
					d="M820 734 q24 10 48 0"
					fill="none"
					stroke="#64748B"
					stroke-width="7"
					stroke-linecap="round"
				/>
				<path
					d="M760 770 q38 -16 76 0"
					fill="none"
					stroke={yellow}
					stroke-width="13"
					stroke-linecap="round"
				/>
				<path d="M916 694 q14 22 0 36 q-14 -14 0 -36 Z" fill="#7DD3FC" />
			</g>
		{:else}
			<g>
				<path
					d="M712 690 l38 32 l-38 32"
					fill="none"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<rect x="808" y="694" width="22" height="62" rx="9" fill={yellow} />
				<line
					x1="748"
					y1="758"
					x2="800"
					y2="758"
					stroke={yellow}
					stroke-width="16"
					stroke-linecap="round"
				/>
				<path
					d="M862 738 q28 34 60 0"
					fill="none"
					stroke={yellow}
					stroke-width="14"
					stroke-linecap="round"
				/>
			</g>
		{/if}

		{#if pose === 'angry'}
			<path
				d="M330 346 q7 24 30 30 q-24 7 -30 30 q-7 -24 -30 -30 q24 -7 30 -30 Z"
				fill="#FF4D4D"
				{stroke}
				stroke-width="8"
				stroke-linejoin="round"
			/>
		{:else if pose === 'winner'}
			<path
				d="M610 342 L636 258 L698 302 L740 236 L782 302 L844 258 L870 342 Z"
				fill={`url(#${g('yellowBall')})`}
				{stroke}
				stroke-width="14"
				stroke-linejoin="round"
			/>
			<circle
				cx="740"
				cy="236"
				r="14"
				fill="#FF5C8A"
				{stroke}
				stroke-width="8"
			/>
			<circle
				cx="636"
				cy="258"
				r="12"
				fill="#4FB3F0"
				{stroke}
				stroke-width="8"
			/>
			<circle
				cx="844"
				cy="258"
				r="12"
				fill="#4CD671"
				{stroke}
				stroke-width="8"
			/>
		{:else if pose === 'music'}
			<path
				d="M382 550 C382 300 1022 300 1022 550"
				fill="none"
				stroke="#FF7043"
				stroke-width="26"
				stroke-linecap="round"
			/>
			<rect
				x="344"
				y="510"
				width="68"
				height="150"
				rx="34"
				fill="#1E293B"
				{stroke}
				stroke-width="14"
			/>
			<rect
				x="992"
				y="510"
				width="68"
				height="150"
				rx="34"
				fill="#1E293B"
				{stroke}
				stroke-width="14"
			/>
			<rect x="356" y="544" width="14" height="82" rx="7" fill="#FF7043" />
			<rect x="1034" y="544" width="14" height="82" rx="7" fill="#FF7043" />
		{/if}

		<!-- screen glare stripes -->
		<path d="M905 575 l55 0 l-95 150 l-55 0 Z" fill="#FFFFFF" opacity="0.05" />
		<path d="M975 575 l35 0 l-95 150 l-35 0 Z" fill="#FFFFFF" opacity="0.05" />

		<!-- BOTTOM BAR: RPL badge + status dots -->
		<rect
			x="462"
			y="910"
			width="230"
			height="86"
			rx="43"
			fill={`url(#${g('yellowPill')})`}
			{stroke}
			stroke-width="11"
		/>
		<text
			x="577"
			y="968"
			text-anchor="middle"
			font-family="Arial, Helvetica, sans-serif"
			font-weight="600"
			font-size="40"
			fill={stroke}
		>
			&gt;&gt; RPL
		</text>

		<circle cx="812" cy="953" r="19" fill="#4CD671" {stroke} stroke-width="5" />
		<circle cx="812" cy="948" r="7" fill="#B6FFC9" opacity="0.7" />
		<circle cx="872" cy="953" r="19" fill={yellow} {stroke} stroke-width="5" />
		<circle cx="872" cy="948" r="7" fill="#FFEFAF" opacity="0.7" />
		<circle cx="932" cy="953" r="19" fill="#FF7043" {stroke} stroke-width="5" />
		<circle cx="932" cy="948" r="7" fill="#FFC4AC" opacity="0.7" />

		<!-- LEFT HAND (tool wins, else pose) -->
		{#if tool}
			<g>
				<rect
					x="330"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
					transform="rotate(36 390 890)"
				/>
				<g transform="translate(282,812)">{@render renderTool(tool)}</g>
				<ellipse
					cx="282"
					cy="812"
					rx="66"
					ry="56"
					fill={hand}
					{stroke}
					stroke-width="13"
					transform="rotate(-10 282 812)"
				/>
				<path
					d="M258 796 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
			</g>
		{:else if pose === 'sleep'}
			<g>
				<rect
					x="330"
					y="820"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="300"
					cy="920"
					rx="70"
					ry="52"
					fill={hand}
					{stroke}
					stroke-width="13"
				/>
				<path
					d="M262 905 q30 20 0 40"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M115 640 l26 58 l-58 -18 Z"
					fill={yellow}
					transform="rotate(14 115 640)"
					opacity="0.7"
				/>
				<text
					x="92"
					y="655"
					font-family="ui-monospace, Menlo, monospace"
					font-weight="700"
					font-size="60"
					fill={yellow}
					opacity="0.85"
					transform="rotate(10 92 655)"
				>
					z
				</text>
			</g>
		{:else if pose === 'search'}
			<g>
				<rect
					x="330"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
					transform="rotate(-55 390 890)"
				/>
				<ellipse
					cx="272"
					cy="760"
					rx="72"
					ry="62"
					fill={hand}
					{stroke}
					stroke-width="13"
					transform="rotate(-12 272 760)"
				/>
				<path
					d="M245 745 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M278 730 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M150 745 l22 46 l-46 -16 Z"
					fill={yellow}
					transform="rotate(12 150 745)"
				/>
				<text
					x="96"
					y="772"
					font-family="ui-monospace, Menlo, monospace"
					font-weight="700"
					font-size="62"
					fill={yellow}
					opacity="0.9"
					transform="rotate(-10 96 772)"
				>
					?
				</text>
			</g>
		{:else if pose === 'cozy'}
			<g>
				<rect
					x="330"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="300"
					cy="855"
					rx="95"
					ry="88"
					fill={hand}
					{stroke}
					stroke-width="14"
				/>
				<path
					d="M250 830 q40 30 0 65"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<path
					d="M285 815 q35 40 -5 85"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M240 880 c-18 -20 8 -48 30 -26 c22 -22 48 6 30 26 l-30 34 Z"
					fill="#FF5C8A"
					{stroke}
					stroke-width="10"
					stroke-linejoin="round"
				/>
				<ellipse
					cx="215"
					cy="746"
					rx="9"
					ry="20"
					fill="#FFFFFF"
					opacity="0.7"
				/>
			</g>
		{:else if pose === 'cheer'}
			<g>
				<path
					d="M175 620 l30 62 l-62 -20 Z"
					fill={yellow}
					transform="rotate(18 175 620)"
				/>
				<path
					d="M150 705 l22 46 l-46 -16 Z"
					fill={yellow}
					transform="rotate(12 150 705)"
				/>
				<rect
					x="330"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
					transform="rotate(55 390 890)"
				/>
				<ellipse
					cx="270"
					cy="700"
					rx="72"
					ry="62"
					fill={hand}
					{stroke}
					stroke-width="13"
					transform="rotate(12 270 700)"
				/>
				<path
					d="M243 685 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M276 670 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
			</g>
		{:else if pose === 'angry'}
			<g>
				<rect
					x="330"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
					transform="rotate(-42 390 890)"
				/>
				<ellipse
					cx="264"
					cy="852"
					rx="66"
					ry="56"
					fill={hand}
					{stroke}
					stroke-width="13"
					transform="rotate(-12 264 852)"
				/>
				<path
					d="M230 836 q22 18 0 36 M258 826 q22 18 0 38"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="7"
					stroke-linecap="round"
				/>
				<path
					d="M168 724 l28 52 l-50 -16 Z"
					fill="#FF7043"
					transform="rotate(12 168 724)"
				/>
			</g>
		{:else}
			<g>
				<path
					d="M175 660 l30 62 l-62 -20 Z"
					fill={yellow}
					transform="rotate(18 175 660)"
				/>
				<path
					d="M150 745 l22 46 l-46 -16 Z"
					fill={yellow}
					transform="rotate(12 150 745)"
				/>
				<rect
					x="330"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="300"
					cy="855"
					rx="95"
					ry="88"
					fill={hand}
					{stroke}
					stroke-width="14"
				/>
				<path
					d="M250 830 q40 30 0 65"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<path
					d="M285 815 q35 40 -5 85"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M255 815 q-45 -10 -48 -68 q-2 -46 34 -50 q34 -3 40 34 l10 70 Z"
					fill={hand}
					{stroke}
					stroke-width="14"
					stroke-linejoin="round"
				/>
				<ellipse
					cx="223"
					cy="742"
					rx="9"
					ry="20"
					fill="#FFFFFF"
					opacity="0.7"
				/>
			</g>
		{/if}

		<!-- RIGHT SIDE -->
		{#if withLaptop}
			<g>
				<ellipse
					cx="1090"
					cy="960"
					rx="72"
					ry="55"
					fill={hand}
					{stroke}
					stroke-width="13"
				/>
				<path
					d="M1045 930 q10 -35 55 -20"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<g transform="translate(950,760) rotate(-16)">
					<path
						d="M0 0 h250 l-14 165 h-250 Z"
						fill={`url(#${g('laptopGrad')})`}
						{stroke}
						stroke-width="14"
						stroke-linejoin="round"
					/>
					<path
						d="M22 20 h206 l-10 125 h-206 Z"
						fill="#111A2E"
						opacity="0.55"
					/>
					<rect x="95" y="10" width="55" height="12" rx="6" fill={yellow} />
					<text
						x="122"
						y="88"
						text-anchor="middle"
						dominant-baseline="central"
						font-family="ui-monospace, Menlo, monospace"
						font-weight="700"
						font-size="42"
						fill="#FFFFFF"
					>
						&lt;/&gt;
					</text>
					<path
						d="M-14 165 h278 l-18 34 h-250 Z"
						fill={`url(#${g('laptopBase')})`}
						{stroke}
						stroke-width="10"
						stroke-linejoin="round"
					/>
				</g>
			</g>
		{:else if toolRight}
			<g>
				<rect
					x="910"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
					transform="rotate(-36 990 890)"
				/>
				<g transform="translate(1095,812) scale(-1 1)">
					{@render renderTool(toolRight)}
				</g>
				<ellipse
					cx="1095"
					cy="812"
					rx="66"
					ry="56"
					fill={hand}
					{stroke}
					stroke-width="13"
					transform="rotate(10 1095 812)"
				/>
				<path
					d="M1119 796 q-16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
			</g>
		{:else if tool}
			<g>
				<rect
					x="910"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="1095"
					cy="855"
					rx="95"
					ry="88"
					fill={hand}
					{stroke}
					stroke-width="14"
				/>
				<path
					d="M1050 830 q40 30 0 65"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<path
					d="M1085 815 q35 40 -5 85"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M1196 618 l26 54 l-54 -18 Z"
					fill={yellow}
					transform="rotate(-16 1196 618)"
				/>
				<path
					d="M1222 700 l19 40 l-40 -14 Z"
					fill={yellow}
					transform="rotate(-10 1222 700)"
					opacity="0.8"
				/>
			</g>
		{:else if pose === 'sleep'}
			<g>
				<rect
					x="910"
					y="820"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="1090"
					cy="920"
					rx="70"
					ry="52"
					fill={hand}
					{stroke}
					stroke-width="13"
				/>
				<path
					d="M1128 905 q30 20 0 40"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<text
					x="1208"
					y="655"
					font-family="ui-monospace, Menlo, monospace"
					font-weight="700"
					font-size="60"
					fill={yellow}
					opacity="0.85"
					transform="rotate(-10 1208 655)"
				>
					z
				</text>
			</g>
		{:else if pose === 'search'}
			<g>
				<rect
					x="910"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="1095"
					cy="865"
					rx="90"
					ry="82"
					fill={hand}
					{stroke}
					stroke-width="14"
				/>
				<path
					d="M1055 838 q38 28 0 60"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<path
					d="M1090 822 q38 34 -4 80"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
			</g>
		{:else if pose === 'cozy'}
			<g>
				<rect
					x="910"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="1095"
					cy="855"
					rx="95"
					ry="88"
					fill={hand}
					{stroke}
					stroke-width="14"
				/>
				<path
					d="M1050 830 q40 30 0 65"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<path
					d="M1085 815 q35 40 -5 85"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M1080 885 c-18 -20 8 -48 30 -26 c22 -22 48 6 30 26 l-30 34 Z"
					fill="#FF5C8A"
					{stroke}
					stroke-width="10"
					stroke-linejoin="round"
				/>
			</g>
		{:else if pose === 'cheer'}
			<g>
				<path
					d="M1140 620 l30 62 l-62 -20 Z"
					fill={yellow}
					transform="rotate(-18 1140 620)"
				/>
				<path
					d="M1168 705 l22 46 l-46 -16 Z"
					fill={yellow}
					transform="rotate(-12 1168 705)"
				/>
				<rect
					x="910"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
					transform="rotate(-55 990 890)"
				/>
				<ellipse
					cx="1125"
					cy="700"
					rx="72"
					ry="62"
					fill={hand}
					{stroke}
					stroke-width="13"
					transform="rotate(-12 1125 700)"
				/>
				<path
					d="M1102 685 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
				<path
					d="M1135 670 q16 12 0 26"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
			</g>
		{:else}
			<g>
				<rect
					x="910"
					y="815"
					width="120"
					height="150"
					rx="40"
					fill={blue}
					{stroke}
					stroke-width="14"
				/>
				<ellipse
					cx="1095"
					cy="855"
					rx="95"
					ry="88"
					fill={hand}
					{stroke}
					stroke-width="14"
				/>
				<path
					d="M1050 830 q40 30 0 65"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<path
					d="M1085 815 q35 40 -5 85"
					fill="none"
					stroke="#B9CBDD"
					stroke-width="6"
					stroke-linecap="round"
					opacity="0.6"
				/>
			</g>
		{/if}
	</g>

	{#if inIce}
		<g pointer-events="none" opacity="0.92">
			<path
				d="M430 388 L470 342 L540 350 L610 316 L690 344 L770 320 L850 350 L940 338 L1002 398 L1018 500 L1060 566 L1034 650 L1064 732 L1018 804 L1028 900 L956 944 L870 928 L790 966 L704 938 L620 966 L548 932 L460 948 L418 876 L382 810 L408 730 L380 650 L410 566 L386 478 Z"
				fill={`url(#${g('ice')})`}
				stroke="#BAE6FD"
				stroke-width="18"
				stroke-linejoin="round"
			/>
			<path
				d="M430 430 L492 476 L448 544 L510 596 L452 664 L500 728 L446 806"
				fill="none"
				stroke="#EFFBFF"
				stroke-width="13"
				stroke-linecap="round"
				stroke-linejoin="round"
				opacity="0.8"
			/>
			<path
				d="M982 426 L930 488 L980 548 L922 620 L974 688 L918 754 L962 824"
				fill="none"
				stroke="#EFFBFF"
				stroke-width="13"
				stroke-linecap="round"
				stroke-linejoin="round"
				opacity="0.8"
			/>
			<path
				d="M540 360 L576 410 L624 366 M846 354 L810 410 L862 466"
				fill="none"
				stroke="#FFFFFF"
				stroke-width="12"
				stroke-linecap="round"
				stroke-linejoin="round"
				opacity="0.9"
			/>
			<circle cx="420" cy="522" r="12" fill="#FFFFFF" opacity="0.85" />
			<circle cx="1018" cy="584" r="10" fill="#FFFFFF" opacity="0.85" />
		</g>
	{/if}

	{#if showBubble}
		<!-- SPEECH BUBBLE (stays upright, never clips) -->
		<g>
			<path
				d="M1035 250 h225 a42 42 0 0 1 42 42 v95 a42 42 0 0 1 -42 42 h-118 l-52 55 v-55 h-55 a42 42 0 0 1 -42 -42 v-95 a42 42 0 0 1 42 -42 Z"
				fill={`url(#${g('bubbleYellow')})`}
				{stroke}
				stroke-width="14"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="1090"
				cy="278"
				rx="26"
				ry="12"
				fill="#FFF3C0"
				opacity="0.65"
				transform="rotate(-18 1090 278)"
			/>
			<text
				x="1147"
				y="345"
				text-anchor="middle"
				dominant-baseline="central"
				font-family="ui-monospace, Menlo, monospace"
				font-weight="700"
				font-size="52"
				fill={stroke}
			>
				{bubbleText}
			</text>
		</g>
	{/if}
</svg>
