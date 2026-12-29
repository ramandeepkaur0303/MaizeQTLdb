import CropScene, { SceneLabel } from './CropScene'

const LABELS: SceneLabel[] = [
  { part: 'tassel', name: 'Flowering time', traits: ['Phenology and maturity'], x: 0, y: 3 },
  { part: 'tassel', name: 'Tassel, silk and fertility', traits: ['Reproductive biology'], x: 97, y: 3, side: 'right' },
  { part: 'leaf', name: 'Leaf blights, rusts and rots', traits: ['Fungal resistance'], x: 97, y: 17, side: 'right' },
  { part: 'leaf', name: 'Height and leaf angle', traits: ['Plant morphology'], x: 0, y: 20 },
  { part: 'ear', name: 'Yield', traits: ['Yield'], x: 97, y: 36, side: 'right' },
  { part: 'ear', name: 'Kernel size and shape', traits: ['Grain and seed morphology'], x: 97, y: 49, side: 'right' },
  { part: 'ear', name: 'Starch, protein and carotenoids', traits: ['Grain quality and composition'], x: 97, y: 62, side: 'right' },
  { part: 'leaf', name: 'Heat and drought', traits: ['Heat tolerance', 'Drought tolerance'], x: 0, y: 41 },
  { part: 'stalk', name: 'Stalk strength and lodging', traits: ['Lodging resistance'], x: 0, y: 57 },
  { part: 'root', name: 'Nematodes', traits: ['Nematode resistance'], x: 0, y: 82, light: true },
  { part: 'root', name: 'Salt', traits: ['Salt tolerance'], x: 97, y: 82, side: 'right', light: true },
]
/** A long arching leaf: base at the stalk, ribbon folding over at the tip. */
function Blade({ y, d, w, h, drop, c }: { y: number; d: 1 | -1; w: number; h: number; drop: number; c: string }) {
  const tip = `${390 + d * w} ${y - h + drop}`
  return (
    <g>
      <path d={`M${390 + d * 4} ${y}C${390 + d * w * 0.25} ${y - h * 1.15} ${390 + d * w * 0.75} ${y - h * 1.2} ${tip}C${390 + d * w * 0.7} ${y - h * 0.86} ${390 + d * w * 0.34} ${y - h * 0.62} ${390 + d * 4} ${y + 26}Z`} fill={c} />
      <path d={`M${390 + d * 4} ${y + 12}C${390 + d * w * 0.28} ${y - h * 0.88} ${390 + d * w * 0.73} ${y - h * 1.03} ${tip}`} stroke="#c6dd8d" strokeWidth="2.4" fill="none" />
    </g>
  )
}

export default function MaizePlant({ counts }: { counts: Record<string, number> }) {
  return (
    <CropScene counts={counts} labels={LABELS} listClass="bg-[#2b1c08] text-white" stage="max-w-[780px] lg:h-[880px]">
      {(dim) => (
        <svg viewBox="0 0 780 880" className="block h-auto w-full lg:h-full" role="img" aria-label="A maize plant from tassel to brace roots, with one ear opened to show the kernels">
          <rect width="780" height="670" fill="#ffd34d" className="lg:hidden" /><rect y="670" width="780" height="210" fill="#2b1c08" className="lg:hidden" />
          <g className="plant-sway" style={{ transformOrigin: '390px 672px' }}>
            <g style={dim('tassel')} fill="none" stroke="#a8662a" strokeLinecap="round">
              <path d="M390 150V24" strokeWidth="6" />{([[-74, 62], [70, 56], [-48, 40], [46, 36], [-92, 98], [90, 92], [-22, 24], [22, 22]] as const).map(([dx, y], i) => <path key={i} d={`M390 ${132 - i * 4}Q${390 + dx * 0.4} ${y + 6} ${390 + dx} ${y}`} strokeWidth="5" strokeDasharray="1 7" />)}
              {([[-74, 62], [70, 56], [-48, 40], [46, 36], [-92, 98], [90, 92], [-22, 24], [22, 22]] as const).map(([dx, y], i) => <path key={'s' + i} d={`M390 ${132 - i * 4}Q${390 + dx * 0.4} ${y + 6} ${390 + dx} ${y}`} strokeWidth="2" />)}
            </g>
            <g style={dim('stalk')}><path d="M381 672L385 140H395L400 672Z" fill="#6f9a35" />{[590, 500, 410, 320, 235, 180].map((y) => <path key={y} d={`M${382 - 1} ${y}H${399}`} stroke="#4d7423" strokeWidth="4" />)}</g>
            <g style={dim('leaf')}>
              <Blade y={596} d={-1} w={176} h={70} drop={96} c="#5f8f2f" /><Blade y={506} d={1} w={150} h={84} drop={120} c="#507f27" /><Blade y={412} d={-1} w={204} h={110} drop={120} c="#6a9c36" />
              <Blade y={326} d={1} w={190} h={96} drop={96} c="#5f8f2f" /><Blade y={240} d={-1} w={168} h={90} drop={82} c="#7aac41" /><Blade y={186} d={1} w={140} h={72} drop={66} c="#6a9c36" />
            </g>
            <g style={dim('ear')} transform="translate(404 520) rotate(20)">
              <path d="M-6 6C-40 -34 -40 -120 -18 -186L0 -150Z" fill="#a9c662" />
              <path d="M0 0C-27 -20 -30 -110 -12 -176C-6 -190 12 -190 18 -176C36 -110 32 -20 6 0Z" fill="#f6b918" />
              {Array.from({ length: 15 }, (_, r) => Array.from({ length: 5 }, (_, c) => { const y = -14 - r * 11.2; const w = 25 * Math.sin(Math.min(1, (r + 3) / 6) * 1.5) * (r > 11 ? 1 - (r - 11) * 0.12 : 1); return <rect key={`${r}-${c}`} x={3 + (c - 2.5) * (w / 2.45)} y={y - 9} width={w / 2.7} height="9.4" rx="3.4" fill={(r * 3 + c) % 7 === 0 ? '#ffe07a' : (r + c) % 3 ? '#ffc93a' : '#eda90c'} /> }))}
              <path d="M4 4C44 -24 50 -96 34 -160C30 -100 26 -50 2 -14Z" fill="#8fb24a" /><path d="M-4 6C-46 -14 -58 -84 -48 -140C-36 -84 -26 -40 0 -10Z" fill="#7da33c" />
              <path d="M-6 -182C-22 -206 -8 -220 -26 -238M0 -184C-4 -212 10 -222 0 -246M6 -183C14 -208 30 -210 28 -236M10 -180C26 -196 40 -194 48 -212" stroke="#b4532a" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </g>
          <g style={dim('root')} fill="none" strokeLinecap="round">
            <path d="M386 632C366 648 350 662 342 690M394 632C414 648 432 662 440 690M386 648C374 660 368 670 364 690M395 648C408 660 414 670 418 690" stroke="#8a9a3e" strokeWidth="6" />
            <path d="M342 690C322 716 300 730 276 770M364 690C350 724 344 750 330 786M390 672C392 716 384 756 392 794M418 690C430 724 440 750 454 786M440 690C462 716 484 730 508 770" stroke="#dcb877" strokeWidth="4" />
            <path d="M310 726C300 746 302 764 296 782M350 730C362 748 360 768 366 786M470 726C482 746 478 764 486 782M428 730C416 748 420 768 414 786" stroke="#dcb877" strokeWidth="2.2" />
          </g>
        </svg>
      )}
    </CropScene>
  )
}
