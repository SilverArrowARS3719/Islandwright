import type { ComponentType } from 'react'
import type { BProps } from './types'
import { Bungalow } from './Housing'
import { CondoStyled, HDBStyled, TerraceStyled, ClinicStyled, SchoolStyled } from './Styles'
import { CommunityClub, FireStation, Hospital, Library, Police } from './Civic'
import { Factory, Hawker, Mall, Office, Shophouse } from './Commerce'
import { Lake, Park, Playground, Stadium, TreeTile } from './Leisure'
import { BusStop, MRT, PowerPlant, Solar, WaterWorks } from './Infra'

export const BUILDINGS: Record<string, ComponentType<BProps>> = {
  hdb: HDBStyled, condo: CondoStyled, terrace: TerraceStyled, landed: Bungalow,
  hospital: Hospital, clinic: ClinicStyled, school: SchoolStyled, police: Police, fire: FireStation, library: Library, cc: CommunityClub,
  hawker: Hawker, shophouse: Shophouse, mall: Mall, office: Office, factory: Factory,
  busstop: BusStop, mrt: MRT,
  park: Park, playground: Playground, lake: Lake, stadium: Stadium, tree: TreeTile,
  power: PowerPlant, solar: Solar, water: WaterWorks,
}
