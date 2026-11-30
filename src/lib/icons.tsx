import { createElement } from "react";
import {
  Atom, BookOpen, Calculator, Coins, Droplets, FlaskConical, Globe2, HeartPulse, Landmark, Leaf, Lightbulb, Magnet, Moon, Ruler, Scale,
  Shapes, Sparkles, Store, Sun, Thermometer, Utensils, Wind, Zap, Microscope, Mountain, Users, Clock, Percent, Triangle, Hash, Sprout, Wheat,
  Brain, Map, Flame, Eye, Bug, Gauge, Mic, Feather, Smile, PawPrint, type LucideIcon,
} from "lucide-react";

const RULES: [RegExp, LucideIcon][] = [
  [/animal/i, PawPrint],
  [/digest|food|eat|nutri|mindful|stomach|intestin|mouth|chew|tiffin/i, Utensils],
  [/breath|respirat|lung/i, Wind], [/heart|health|disease|immun|vaccin|adolesc/i, HeartPulse],
  [/plant|leaf|photosyn|xylem|chlorophyll/i, Leaf], [/seed|grow|farming|crop/i, Sprout], [/agricultur|harvest/i, Wheat],
  [/electric|circuit|current|battery|bulb/i, Zap], [/magnet/i, Magnet], [/acid|base|substance|solut|chemical|mixture|element|compound/i, FlaskConical],
  [/matter|particle|atom/i, Atom], [/light|mirror|lens|shadow|reflect/i, Lightbulb], [/heat|temperature|thermo/i, Thermometer],
  [/water|rain|state of|evapor|condens/i, Droplets], [/pressure|wind|storm|cyclone|weather|climate/i, Wind],
  [/moon|sky|eclipse|time with the skies/i, Moon], [/sun|earth|planet|beyond earth/i, Sun], [/microb|invisible|micro-?organ|bacteria/i, Microscope],
  [/measure|length|motion|time/i, Ruler], [/force/i, Gauge], [/nature|harmony|ecosystem|living|creature|diversity/i, Bug],
  [/fraction|decimal|point|percent|proportion|ratio/i, Percent], [/triangle|lines|angle|quadrilateral|geometr|symmetr|construct|tiling|twins|pythag|baudhayana/i, Triangle],
  [/number|prime|integer|zero|square|cube|power|arithmetic|large numbers/i, Hash], [/algebra|expression|unknown|letter/i, Calculator], [/area|perimeter|data|dots/i, Shapes],
  [/constitution|govern|democra|franchise|parliament|panchayat|rulers/i, Scale], [/money|barter|market|production|work|economic/i, Coins], [/store|shop/i, Store],
  [/map|locat|ocean|continent|landform|geograph/i, Globe2], [/mountain|plateau/i, Mountain], [/empire|history|civilisation|era|maratha|gupta|colonial|sacred|cities|bharat/i, Landmark],
  [/family|community|unity|home to many|neighbour/i, Users], [/fire|burn|rust|change/i, Flame], [/see|eye|vision/i, Eye], [/brain|think|investigat|scien/i, Brain],
  [/poem|story|tale|fox|raven|tree|kite|friend|chair|wit|wisdom|summit|river|boat|travel/i, Feather], [/speak|say|funny/i, Mic], [/clock|minute/i, Clock],
];
const BY_SUBJECT: Record<string, LucideIcon> = { Science: Atom, Maths: Calculator, "Social Science": Map, English: BookOpen };

export function topicIcon(title: string, subject?: string | null): LucideIcon {
  for (const [re, ic] of RULES) if (re.test(title)) return ic;
  return (subject && BY_SUBJECT[subject]) || Sparkles;
}

const TINTS = ["bg-[#f2efff] text-[#7c5cff]", "bg-[#e4f6ee] text-[#14a06b]", "bg-[#fff4dc] text-[#d98a06]", "bg-[#fdeaeb] text-[#e0484f]", "bg-[#e6f0ff] text-[#2f6fdf]", "bg-[#fbe9f7] text-[#b93a98]"];
export function tint(key: string | number) {
  const n = typeof key === "number" ? key : [...key].reduce((s, c) => s + c.charCodeAt(0), 0);
  return TINTS[n % TINTS.length];
}

export function TopicBadge({ title, subject, size = 40, tone }: { title: string; subject?: string | null; size?: number; tone?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-[12px] ${tone || tint(title)}`} style={{ width: size, height: size }} aria-hidden>
      {createElement(topicIcon(title, subject), { style: { width: size * 0.5, height: size * 0.5 }, strokeWidth: 2.2 })}
    </span>
  );
}
export { Smile };
