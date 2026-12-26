// The shared vocabulary of the game. Story files may only use names listed here,
// and the 3D sets, characters and audio must provide every name listed here.

// ---------------------------------------------------------------- characters
export const MAIN = ['daniel', 'maya', 'adrian', 'elena', 'noah', 'sofia', 'marcus', 'claire', 'ethan', 'victor', 'amara', 'gabriel'] as const;
export const MINOR = ['walter', 'tessa', 'jonah', 'halloran', 'priya', 'lena', 'officer', 'pell', 'ronan', 'dace', 'miriam', 'lila', 'lang', 'kessler', 'iris', 'guard', 'guard2', 'reporter', 'passenger1', 'passenger2', 'mother', 'girl', 'trapped', 'caller', 'runaway'] as const;
export type MainId = (typeof MAIN)[number];
export type MinorId = (typeof MINOR)[number];
export type CharId = MainId | MinorId;
/** Speakers that have no body: voices on speakers, radios, phones, captions. */
export const VOICES = { pa: 'Announcement', radio: 'Radio', phone: 'Unknown contact', system: 'System', crowd: 'Passengers', tv: 'News broadcast' } as const;
export type VoiceId = keyof typeof VOICES;
export type SpeakerId = CharId | VoiceId | 'you';

export const NAMES: Record<CharId, { name: string; short: string; role: string; age: number }> = {
  daniel: { name: 'Daniel Cross', short: 'Daniel', role: 'Former emergency medical responder', age: 42 },
  maya: { name: 'Maya Reyes', short: 'Maya', role: 'Documentary journalist', age: 29 },
  adrian: { name: 'Adrian Vale', short: 'Adrian', role: 'Business executive', age: 51 },
  elena: { name: 'Elena Marquez', short: 'Elena', role: 'Senior flight attendant', age: 34 },
  noah: { name: 'Noah Bennett', short: 'Noah', role: 'IT technician, radio amateur', age: 26 },
  sofia: { name: 'Dr. Sofia Laurent', short: 'Sofia', role: 'Emergency physician', age: 38 },
  marcus: { name: 'Marcus Hale', short: 'Marcus', role: 'Construction contractor', age: 45 },
  claire: { name: 'Claire Bennett', short: 'Claire', role: 'Primary school teacher', age: 32 },
  ethan: { name: 'Ethan Bennett', short: 'Ethan', role: 'University student', age: 21 },
  victor: { name: 'Victor Sloane', short: 'Victor', role: 'Former government security official', age: 58 },
  amara: { name: 'Amara Okafor', short: 'Amara', role: 'Airport operations coordinator', age: 27 },
  gabriel: { name: 'Gabriel Voss', short: 'Gabriel', role: 'Rescue network coordinator', age: 46 },
  walter: { name: 'Walter Finch', short: 'Walter', role: 'Retired teacher', age: 71 },
  tessa: { name: 'Tessa Quill', short: 'Tessa', role: 'Passenger, seat 19A', age: 31 },
  jonah: { name: 'Jonah Pike', short: 'Jonah', role: 'Courier', age: 36 },
  halloran: { name: 'Captain Rhys Halloran', short: 'Captain', role: 'Captain, Flight 702', age: 55 },
  priya: { name: 'Priya Nair', short: 'Priya', role: 'First officer, Flight 702', age: 33 },
  lena: { name: 'Lena Cross', short: 'Lena', role: 'Vesper operations desk', age: 40 },
  officer: { name: 'Security Officer', short: 'Officer', role: 'Vesper airport security', age: 39 },
  pell: { name: 'Owen Pell', short: 'Pell', role: 'Calder ground worker', age: 48 },
  ronan: { name: 'Ronan', short: 'Ronan', role: 'Holds the Ironhaven depot', age: 49 },
  dace: { name: 'Dace', short: 'Dace', role: 'Ironhaven mechanic', age: 24 },
  miriam: { name: 'Miriam', short: 'Miriam', role: 'Leads the Saint Oran shelter', age: 63 },
  lila: { name: 'Lila', short: 'Lila', role: 'Child at Saint Oran', age: 8 },
  lang: { name: 'Teodor Lang', short: 'Lang', role: 'Prisoner at Blackridge', age: 52 },
  kessler: { name: 'Director Judith Kessler', short: 'Kessler', role: 'Administrator, Haven Point', age: 57 },
  iris: { name: 'Dr. Iris Wren', short: 'Iris', role: 'The Meridian', age: 41 },
  guard: { name: 'Guard', short: 'Guard', role: 'Armed guard', age: 30 },
  guard2: { name: 'Guard', short: 'Guard', role: 'Armed guard', age: 34 },
  reporter: { name: 'News Reporter', short: 'Reporter', role: 'Channel 9', age: 37 },
  passenger1: { name: 'Passenger', short: 'Man', role: 'Passenger', age: 44 },
  caller: { name: 'Man on the phone', short: 'Man', role: 'Passenger', age: 38 },
  runaway: { name: 'Passenger', short: 'Man', role: 'Passenger', age: 35 },
  passenger2: { name: 'Passenger', short: 'Woman', role: 'Passenger', age: 36 },
  mother: { name: 'Mother', short: 'Mother', role: 'Passenger', age: 35 },
  girl: { name: 'Girl', short: 'Girl', role: 'Passenger', age: 7 },
  trapped: { name: 'Trapped Survivor', short: 'Survivor', role: 'Calder airport', age: 28 },
};

export const POSES = ['stand', 'sit', 'walk', 'run', 'lean', 'crouch', 'cower', 'lie', 'kneel', 'arms_crossed', 'hands_up', 'point', 'radio', 'phone', 'write', 'carry', 'hurt', 'pound', 'slump', 'reach', 'sleep', 'die'] as const;
export type Pose = (typeof POSES)[number];
export const EMOTIONS = ['neutral', 'worried', 'afraid', 'angry', 'sad', 'warm', 'cold', 'shock', 'pain', 'tired', 'suspicious', 'desperate', 'relieved'] as const;
export type Emotion = (typeof EMOTIONS)[number];

// ---------------------------------------------------------------- sets
// marks  = places a character can stand or sit
// views  = fixed camera viewpoints for establishing shots
// spots  = physical things the player can walk to and use in exploration
// moods  = lighting states
// run    = has data for a 3D danger run: 'sun' (moving daylight) or 'guard' (patrols)
export const SETS = {
  terminal: {
    note: 'Vesper International, Gate 14 lounge. Tall windows on the airfield, TVs, seat rows, gate desk, small shop, jet bridge door.',
    marks: ['gate_desk', 'gate_door', 'tv', 'seat_a', 'seat_b', 'seat_c', 'window', 'shop', 'pillar', 'aisle', 'entrance', 'charger', 'center'],
    views: ['wide', 'windows', 'tv_close', 'gate', 'entrance', 'hands', 'ceiling'],
    spots: ['tv', 'departure_board', 'shop_shelf', 'charger', 'window', 'suitcase', 'first_aid', 'staff_door', 'bag', 'vending'],
    moods: ['dusk', 'panic', 'blackout'], run: null,
  },
  cabin: {
    note: 'Flight 702 cabin, 3+3 seats, one aisle, galley at the front, crew door to flight deck, shades down.',
    marks: ['aisle_front', 'aisle_mid', 'aisle_back', 'galley', 'deck_door', 'seat_3a', 'seat_3c', 'seat_7c', 'seat_7d', 'seat_14a', 'seat_14b', 'seat_14c', 'seat_14d', 'seat_19a', 'seat_19c', 'seat_22c', 'your_seat', 'rear_galley'],
    views: ['wide_front', 'wide_back', 'galley', 'window', 'aisle_low', 'overhead', 'your_seat'],
    spots: ['med_locker', 'manifest_clip', 'overhead_bin', 'seat_22c', 'galley_drawer', 'crew_phone', 'window_shade', 'floor_blood', 'trolley', 'bag_19a', 'jumpseat', 'rear_door'],
    moods: ['evening', 'night', 'dark', 'alert', 'dawn'], run: null,
  },
  flightdeck: {
    note: 'Cockpit of Flight 702. Two pilot seats, jump seat, instruments, windscreen.',
    marks: ['left_seat', 'right_seat', 'jump_seat', 'doorway', 'behind'],
    views: ['wide', 'windscreen', 'panel', 'pilots'],
    spots: ['radio_panel', 'nav_chart', 'fuel_gauge', 'logbook', 'breakers'],
    moods: ['night', 'storm', 'dawn', 'alert'], run: null,
  },
  sky: {
    note: 'Exterior of the aircraft in flight above clouds. Used for travel cutscenes, intro and main menu.',
    marks: [], views: ['chase', 'wing', 'below', 'front', 'far', 'top', 'nose', 'menu'], spots: [],
    moods: ['sunset', 'night', 'storm', 'dawn'], run: null,
  },
  apron: {
    note: 'Outdoor tarmac with Flight 702 parked, stairs, terminal building, service vehicles. Used for arrivals and departures anywhere.',
    marks: ['stairs_foot', 'stairs_top', 'nose', 'wing', 'fuel_truck', 'terminal_glass', 'open', 'engine', 'cargo_door'],
    views: ['wide', 'stairs', 'glass', 'runway', 'nose_low', 'engine', 'takeoff', 'landing', 'from_window'],
    spots: ['fuel_hose', 'cargo_door', 'engine_panel', 'crate', 'ground_radio', 'truck_cab'],
    moods: ['bright', 'night', 'rain', 'fog', 'snow', 'predawn'], run: null,
  },
  calder: {
    note: 'Calder International, abandoned hall at night. Suitcases everywhere, flickering lights, glass concourse on the east side.',
    marks: ['doors', 'center', 'desk', 'escalator', 'concourse_start', 'concourse_end', 'shutter', 'bench', 'service_door', 'trapped_spot'],
    views: ['wide', 'concourse', 'board', 'escalator', 'low_cases', 'glass_roof'],
    spots: ['suitcase', 'info_desk', 'medical_station', 'security_office', 'service_door', 'shutter', 'vending', 'body_sheet', 'phone', 'map_wall'],
    moods: ['night', 'predawn', 'sunrise'], run: 'sun',
  },
  calder_ops: {
    note: 'Calder maintenance building: workshop, generator, bunks, and the control room behind glass.',
    marks: ['generator', 'table', 'bunk', 'console', 'door', 'shelves', 'glass', 'cage'],
    views: ['wide', 'control_room', 'generator', 'table', 'shelves'],
    spots: ['generator', 'console', 'comm_log', 'shelf_parts', 'shelf_food', 'fuel_valve', 'locker', 'radio_mast', 'cage_lock', 'photo_wall'],
    moods: ['lamplight', 'dead', 'alarm'], run: null,
  },
  iron_yard: {
    note: 'Ironhaven fuel depot at night. Tanks, pipes, floodlights, a fire barrel, armed survivors, a gate made of trucks.',
    marks: ['gate', 'barrel', 'tank', 'truck', 'office_steps', 'center', 'catwalk', 'fence', 'pump'],
    views: ['wide', 'gate', 'barrel', 'catwalk', 'tanks'],
    spots: ['pump', 'office_window', 'truck_cab', 'pipe_valve', 'notice_board', 'fence_gap', 'barrel', 'crate'],
    moods: ['night', 'alarm', 'rain'], run: null,
  },
  iron_warehouse: {
    note: 'Ironhaven warehouse. Tall racks, red work lights, patrolling guards.',
    marks: ['entry', 'rack_a', 'rack_b', 'cage', 'loading_door', 'office', 'center'],
    views: ['wide', 'racks', 'cage', 'from_above'],
    spots: ['fuel_coupling', 'breaker_box', 'guard_table', 'side_door', 'tool_bench', 'ledger', 'medical_crate'],
    moods: ['dark', 'alarm'], run: 'guard',
  },
  oran_hotel: {
    note: 'Old seaside hotel at Port Saint Oran. Lobby and dining room, oil lamps, boarded windows, children\'s drawings.',
    marks: ['front_desk', 'fireplace', 'table_a', 'table_b', 'stairs', 'door', 'window', 'cellar_door', 'piano', 'corner'],
    views: ['wide', 'fireplace', 'stairs', 'table', 'cellar', 'drawings'],
    spots: ['guest_book', 'drawings', 'piano', 'medicine_cabinet', 'cellar_door', 'fireplace', 'locked_box', 'radio', 'beam', 'coat_rack'],
    moods: ['lamplight', 'storm', 'collapse'], run: null,
  },
  oran_quay: {
    note: 'Saint Oran seafront. Stone quay, fishing boats, lighthouse, wet cobbles.',
    marks: ['quay_edge', 'boat', 'lighthouse', 'bench', 'steps', 'nets'],
    views: ['wide', 'sea', 'lighthouse', 'boats', 'bench'],
    spots: ['boat_cabin', 'nets', 'phone_box', 'lighthouse_door', 'crates', 'mooring'],
    moods: ['night', 'fog', 'predawn'], run: null,
  },
  ridge_field: {
    note: 'Blackridge military airfield. Floodlights, fences, watchtower, hangars, a line of waiting people.',
    marks: ['checkpoint', 'queue_a', 'queue_b', 'floodlight', 'hangar_door', 'fence', 'jeep', 'bus'],
    views: ['wide', 'checkpoint', 'queue', 'tower', 'bus'],
    spots: ['checkpoint_table', 'fence', 'bus', 'jeep', 'noticeboard', 'tower_ladder'],
    moods: ['floodlit', 'lockdown', 'rain'], run: null,
  },
  ridge_hall: {
    note: 'Blackridge assessment hall. White, clean, desks, curtains, medical bay, Gabriel\'s office behind glass.',
    marks: ['desk', 'chair', 'curtain', 'medbay', 'office', 'line', 'exit', 'screen'],
    views: ['wide', 'desk', 'office', 'screen', 'medbay'],
    spots: ['assessment_file', 'medicine_shelf', 'computer', 'office_safe', 'bin', 'keycard_rack', 'wall_map', 'vent'],
    moods: ['clean', 'dim', 'lockdown'], run: null,
  },
  ridge_tunnel: {
    note: 'Maintenance tunnel and cells under Blackridge. Pipes, puddles, grated doors, patrols.',
    marks: ['hatch', 'cell', 'cell_door', 'junction', 'pipes', 'exit_ladder', 'server_room'],
    views: ['wide', 'cell', 'junction', 'pipes', 'ladder'],
    spots: ['cell_lock', 'server_rack', 'fuse_box', 'pipe_note', 'exit_ladder', 'locker', 'guard_radio'],
    moods: ['dim', 'lockdown'], run: 'guard',
  },
  haven_atrium: {
    note: 'Haven Point underground atrium. Concrete, warm lamps, plants under grow lights, long council table, residential doors.',
    marks: ['council_head', 'council_left', 'council_right', 'lift', 'garden', 'residence', 'clinic_door', 'balcony', 'center', 'gate'],
    views: ['wide', 'council', 'lift', 'garden', 'balcony'],
    spots: ['council_table', 'garden', 'residence_door', 'clinic_door', 'intercom', 'supply_hatch', 'memorial', 'lift_panel', 'child_toy'],
    moods: ['warm', 'empty', 'alert'], run: null,
  },
  haven_archive: {
    note: 'Restricted research section and communications room. Server racks, tape archive, light-box wall, big antenna console.',
    marks: ['terminal', 'racks', 'lightbox', 'antenna_console', 'door', 'table', 'vault'],
    views: ['wide', 'lightbox', 'console', 'racks', 'table'],
    spots: ['terminal', 'tape_reel', 'lightbox', 'antenna_console', 'manifest_drawer', 'vault', 'photo_file', 'recorder', 'shredder'],
    moods: ['dim', 'empty', 'alert'], run: null,
  },
  meridian_ext: {
    note: 'The Meridian. Frozen plateau, colossal steel eastern doors in a cliff, antenna mast, aircraft half buried in snow.',
    marks: ['doors', 'panel', 'mast', 'aircraft', 'ridge', 'side_hatch', 'camp', 'center'],
    views: ['wide', 'doors', 'mast', 'horizon', 'aircraft', 'camp'],
    spots: ['door_panel', 'mast_box', 'side_hatch', 'frozen_camp', 'manual_wheel', 'body_sheet', 'beacon'],
    moods: ['night', 'firstlight', 'sunrise'], run: 'sun',
  },
  meridian_core: {
    note: 'Inside The Meridian. Vast round hall, dead garden, ring of empty beds, broadcast desk, inner door.',
    marks: ['inner_door', 'broadcast_desk', 'beds', 'garden', 'console', 'center', 'window_slit', 'hall'],
    views: ['wide', 'desk', 'beds', 'inner_door', 'dome'],
    spots: ['broadcast_desk', 'capacity_console', 'iris_recorder', 'beds', 'garden', 'log_wall', 'west_map', 'inner_door'],
    moods: ['dark', 'alive', 'firstlight'], run: null,
  },
} as const;
export type SetId = keyof typeof SETS;
export type MarkOf<S extends SetId> = (typeof SETS)[S]['marks'][number];
export type ViewOf<S extends SetId> = (typeof SETS)[S]['views'][number];
export type SpotOf<S extends SetId> = (typeof SETS)[S]['spots'][number];
export type MoodOf<S extends SetId> = (typeof SETS)[S]['moods'][number];

// ---------------------------------------------------------------- audio
export const AMBIENCES = ['none', 'terminal', 'terminal_panic', 'cabin', 'cabin_quiet', 'flightdeck', 'sky_wind', 'tarmac_wind', 'abandoned_hall', 'generator_room', 'depot_night', 'warehouse', 'hotel_fire', 'storm_indoors', 'sea_night', 'airfield', 'sterile_hall', 'tunnel', 'bunker', 'archive_hum', 'arctic_wind', 'meridian_hall', 'menu'] as const;
export type AmbienceId = (typeof AMBIENCES)[number];
export const MUSIC = ['none', 'menu', 'intro', 'unease', 'dread', 'tension', 'chase', 'sunrise', 'sorrow', 'warmth', 'mystery', 'betrayal', 'confrontation', 'hope', 'finale', 'credits'] as const;
export type MusicId = (typeof MUSIC)[number];
export const SFX = ['chime', 'phone_buzz', 'phone_ring', 'tv_glitch', 'explosion_far', 'explosion_near', 'glass_break', 'glass_pound', 'crowd_scream', 'crowd_gasp', 'crowd_murmur', 'door_open', 'door_close', 'door_heavy', 'door_lock', 'door_slam', 'metal_creak', 'metal_bang', 'seatbelt_ding', 'engine_start', 'engine_takeoff', 'engine_fail', 'touchdown', 'turbulence', 'alarm_cockpit', 'alarm_base', 'alarm_low', 'static_burst', 'radio_click', 'radio_voice', 'morse', 'gunshot', 'gun_cock', 'punch', 'body_fall', 'gasp', 'cough', 'crying', 'whisper', 'heartbeat', 'breath_fast', 'footsteps', 'footsteps_run', 'paper', 'pickup', 'zip_bag', 'keys', 'lock_click', 'switch', 'sparks', 'power_down', 'power_up', 'generator_cough', 'liquid', 'pump', 'valve', 'wind_gust', 'thunder', 'rain_burst', 'wave', 'gull', 'fire_whoosh', 'sun_burn', 'sun_hum', 'collapse', 'rubble', 'truck', 'dog', 'whistle', 'piano_note', 'tape_start', 'tape_stop', 'keyboard', 'beep_ok', 'beep_error', 'flatline', 'monitor_beep', 'ice_crack', 'giant_door', 'stinger_soft', 'stinger_hard', 'reveal', 'ui_move', 'ui_select', 'ui_back', 'ui_open', 'ui_type', 'ui_tick', 'flap', 'objective', 'evidence', 'decision', 'timer_tick', 'success', 'fail'] as const;
export type SfxId = (typeof SFX)[number];
