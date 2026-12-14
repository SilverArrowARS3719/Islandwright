import { NEED_LABEL, NEEDS, type Stats } from './sim'
import type { Need } from './catalog'

export interface Comment {
  name: string
  age: number
  job: string
  mood: 'happy' | 'neutral' | 'angry'
  text: string
}

const PEOPLE: [string, number, string][] = [
  ['Wei Ling Tan', 34, 'Nurse'], ['Arjun Pillai', 41, 'Bus captain'], ['Siti Rahmah', 28, 'Teacher'],
  ['Marcus Lim', 19, 'Student'], ['Auntie Mei', 67, 'Retiree'], ['Daniel Ong', 45, 'Engineer'],
  ['Priya Nair', 31, 'Designer'], ['Hafiz Ismail', 38, 'Hawker'], ['Grace Chua', 52, 'Accountant'],
  ['Jun Hao', 24, 'Footballer'], ['Farah Aziz', 36, 'Mum of three'], ['Uncle Kumar', 72, 'Retiree'],
  ['Chloe Wong', 16, 'Secondary student'], ['Ravi Menon', 48, 'Doctor'], ['Nur Aisyah', 29, 'Barista'],
  ['Ethan Koh', 33, 'Software dev'], ['Lakshmi Devi', 58, 'Shop owner'], ['Ben Teo', 27, 'Delivery rider'],
]

const BAD: Record<Need, string[]> = {
  health: ['My dad had to travel so far to see a doctor. We need a hospital or clinic nearby!', 'No clinic near our block. Even a fever means a long trip.'],
  education: ['My kids wake up at 5am because the nearest school is so far.', 'Where do our children study? We need a school in this area.'],
  safety: ['Feels a bit unsafe walking home at night. Can we get a police post?', 'If there is a fire, how fast can help come? No fire station nearby!'],
  fun: ['Weekends are so boring here. Nothing to do!', 'We need a community club or something fun for the youth.'],
  shopping: ['Need to buy groceries but there are no shops around.', 'A mall would be so shiok. Nowhere to shop!'],
  food: ['Where is the hawker centre? I just want cheap good food lah.', 'No food options near home. I am cooking instant noodles every night.'],
  transit: ['Waited forever and there is no bus stop near my place.', 'Too far from public transport. We need buses or an MRT.'],
  green: ['So much concrete. Can we have parks and trees please?', 'My kids have nowhere green to run around.'],
}
const GOOD: Record<Need, string[]> = {
  health: ['The hospital is so close, I feel safe raising my family here.'],
  education: ['Love that the school is walking distance from home!'],
  safety: ['Very safe neighbourhood. I can jog at midnight.'],
  fun: ['So many things to do on weekends — love it!'],
  shopping: ['Shopping is super convenient now.'],
  food: ['The hawker centre near my block is the best thing ever.'],
  transit: ['Getting around by bus is so easy.'],
  green: ['The park near my block is beautiful in the evening.'],
}

function pick<T>(arr: T[], seed: number) { return arr[Math.abs(Math.floor(seed)) % arr.length] }

export function localFeedback(s: Stats, season: number, country: string): { comments: Comment[]; suggestions: string[] } {
  const comments: Comment[] = []
  const suggestions: string[] = []
  let k = season * 7
  const person = () => pick(PEOPLE, k++ * 5 + season)
  const say = (mood: Comment['mood'], text: string) => { const [name, age, job] = person(); comments.push({ name, age, job, mood, text }) }

  if (!s.population) {
    say('angry', `Nobody can live in ${country || 'this country'} yet! Build homes next to roads.`)
    suggestions.push('Place HDB blocks or houses and connect them with roads.')
    return { comments, suggestions }
  }
  const ranked = [...NEEDS].sort((a, b) => s.coverage[a] - s.coverage[b])
  for (const n of ranked.slice(0, 3)) if (s.coverage[n] < 0.75) {
    say(s.coverage[n] < 0.35 ? 'angry' : 'neutral', pick(BAD[n], k + season))
    suggestions.push(`Improve ${NEED_LABEL[n].toLowerCase()} — only ${Math.round(s.coverage[n] * 100)}% of residents are covered.`)
  }
  if (s.housingCapacity < s.demand) {
    say('angry', `Housing waiting list is so long! ${s.demand - s.housingCapacity} people still need a home.`)
    suggestions.push(`Build more homes: demand is ${s.demand}, capacity is ${s.housingCapacity}. It grows every year.`)
  }
  if (s.employment < 0.8) { say('neutral', 'I have been looking for a job for months. Need more offices or shops.'); suggestions.push('Add jobs: offices, malls, factories or shophouses.') }
  if (s.congestion > 0.35) { say('angry', 'The traffic jam this morning was crazy. More roads or better buses please!'); suggestions.push('Reduce traffic with bus stops, an MRT, or more roads.') }
  if (s.pollution > 0.15) { say('angry', 'The smoke from the factory/power plant is making my asthma worse.'); suggestions.push('Move polluting buildings away from homes, or go solar.') }
  if (s.noise > 0.25) say('neutral', 'Very noisy here at night. Can not sleep.')
  if (s.power < 1) { say('angry', 'Blackout again! Need more power.'); suggestions.push('Build a power plant or solar farm.') }
  if (s.water < 1) { say('angry', 'Water pressure is so weak. Taps are dripping.'); suggestions.push('Build Water Works.') }
  if (s.unconnected > 0) suggestions.push(`${s.unconnected} building(s) are not next to a road, so nobody can use them.`)

  for (const n of [...ranked].reverse().slice(0, 3)) if (s.coverage[n] >= 0.85) say('happy', pick(GOOD[n], k))
  if (comments.filter((c) => c.mood === 'happy').length === 0 && comments.length < 3) say('neutral', `${country} is getting there. Keep building!`)
  return { comments: comments.slice(0, 7), suggestions: suggestions.slice(0, 4) }
}

export async function geminiFeedback(key: string, s: Stats, season: number, country: string, morale: number, layout: string) {
  const prompt = `You are simulating citizens of a fictional island nation called "${country}" in a city-builder game. Year ${season} of 10 just ended.
City stats (coverage values are 0-1 fraction of residents served): ${JSON.stringify({ ...s, morale })}
Buildings: ${layout}
Write feedback as JSON: {"comments":[{"name":string,"age":number,"job":string,"mood":"happy"|"neutral"|"angry","text":string}],"suggestions":[string]}
Give 5-7 comments from diverse Singapore-style residents (casual, specific, some Singlish ok, max 25 words each) that reflect the real stats — complain about the weakest areas, praise the strongest. Give 3-4 concrete, actionable suggestions for the city designer referencing building types available (HDB, condo, hospital, polyclinic, school, police, fire station, library, community club, hawker centre, shophouses, mall, office, factory, road, bus stop, MRT, park, playground, lake, football stadium, power plant, solar farm, water works).`
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.9 } }),
  })
  if (!res.ok) throw new Error('Gemini ' + res.status)
  const data = await res.json()
  const parsed = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}')
  if (!Array.isArray(parsed.comments) || !parsed.comments.length) throw new Error('Bad Gemini response')
  const moods = ['happy', 'neutral', 'angry']
  return {
    comments: (parsed.comments as Comment[]).slice(0, 7).map((c) => ({ ...c, mood: moods.includes(c.mood) ? c.mood : 'neutral', text: String(c.text) })),
    suggestions: (parsed.suggestions ?? []).slice(0, 4).map(String) as string[],
  }
}
