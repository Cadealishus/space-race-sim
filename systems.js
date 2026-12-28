// What the cockpit switches are wired to. No graphics here: switch positions in, ship state and lamp states out.
import * as P from './physics.js';
import LIST from './controls.js';

// Switches set for flight. Anything not listed starts where the model has it, and every breaker starts pushed in
const FLIGHT = {
  'lm1.toggle.aca_prop': 1, 'lm2.toggle.aca_prop': 1, 'lm1.toggle.man_throt': 1, 'lm1.toggle.mode_sel': 1, 'lm1.toggle.prplnt_qty_mon': 1, 'lm1.toggle.guid_cont': 1, 'lm1.toggle.attitude_mon': 1, 'lm2.toggle.attitude_mon': 1, 'lm1.toggle.bal_cpl': 1, 'lm1.toggle.att_transl': 1, 'lm1.toggle.eng_arm': -1, 'lm1.toggle.rate_scale': 1, 'lm1.toggle.shft_trun': 1, 'lm1.knob.helium_mon': 2,
  'lm2.knob.glycol': 1, 'lm2.knob.suit_fan': 1, 'lm2.knob.o2_h2o_qty_mon': 1, 'lm2.knob.rcs_temp_press_mon': 1, 'lm3.toggle.flood': 1, 'lm3.knob.flood_ovhd_fwd': .6, 'lm3.toggle.side_panels': 1, 'lm3.toggle.eng_gmbl': 1, 'lm3.toggle.ldg_ant': 1, 'lm3.toggle.mode_control_ags': 0, 'lm3.knob.rendezvous_radar': 2, 'lm3.toggle.slew_rate': 1, 'lm3.toggle.attitude_control_pitch': 1, 'lm3.toggle.attitude_control_yaw': 1, 'lm3.toggle.attitude_control_roll': 1,
  'lm3.toggle.rcs_heater_quad_1': 1, 'lm3.toggle.rcs_heater_quad_2': 1, 'lm3.toggle.rcs_heater_quad_3': 1, 'lm3.toggle.rcs_heater_quad_4': 1, 'lm4.toggle.aca_4_jet_cdr': 1, 'lm4.toggle.aca_4_jet_lmp': 1, 'lm4.toggle.ttca_transl_cdr': 1, 'lm4.toggle.ttca_transl_lmp': 1, 'lm5.toggle.mission_timer_cont': 1, 'lm5.toggle.side_panels': 1, 'lm5.knob.anun_num': .7, 'lm5.knob.integral': .7, 'lm5.knob.flood_ovhd_fwd': .6, 'lm6.toggle.ags_status': 1,
  'lm8.toggle.s_band_t_r': 1, 'lm8.toggle.audio_cont': 1, 'lm8.toggle.audio_ics': 1, 'lm12.toggle.s_band_t_r': 1, 'lm12.toggle.audio_cont': 1, 'lm12.toggle.audio_ics': 1, 'lm12.toggle.track_mode': 1, 'lm12.knob.s_band_antenna': 2, 'lm12.toggle.s_band_modulate': 1, 'lm12.toggle.s_band_xmtr_rcvr': 1, 'lm12.toggle.s_band_pwr_ampl': 1, 'lm12.toggle.s_band_voice': 1, 'lm12.toggle.s_band_pcm': 1, 'lm12.toggle.telemetry_pcm': 1, 'lm14.toggle.inverter': 1, 'lm14.knob.power_temp_mon': 9
};
for (const s of 'ab') for (const q of [1, 2, 3, 4]) FLIGHT[`lm2.toggle.lgc_thruster_sys_${s}_quad_${q}`] = 1;

// What each control does here. Anything missing from this list moves and clicks, but nothing is connected to it
const WHAT = {
  'lm1.toggle.eng_arm': 'Picks which engine may fire. Off means no engine at all', 'lm1.toggle.thr_cont': 'Auto lets Hover work the throttle. Man gives it to you', 'lm1.toggle.guid_cont': 'Which computer steers. The backup (AGS) can hold attitude but can’t land for you', 'lm1.push.abort': 'Give up the landing: upright, full throttle', 'lm1.raise.abort_stage': 'Drop the legs and leave on the ascent engine', 'lm1.raise.master_alarm': 'Push to silence the alarm', 'lm2.raise.master_alarm': 'Push to silence the alarm',
  'lm1.toggle.x_pointer_scale': 'Cross pointers: 200 ft/s across, or 20', 'lm3.toggle.x_pointer_scale': 'Cross pointers on the right side: 200 ft/s, or 20', 'lm1.toggle.rate_scale': 'Turn rate needles: 25 degrees a second, or 5', 'lm1.toggle.rate_err_mon': 'What the cross pointers read', 'lm2.toggle.rate_err_mon': 'What the cross pointers read', 'lm1.toggle.attitude_mon': 'Which computer drives the ball', 'lm2.toggle.attitude_mon': 'Which computer drives the ball', 'lm1.toggle.mode_sel': 'Where the altitude tape gets its numbers. The radar only sees below 12 km', 'lm1.toggle.rng_alt_mon': 'Tape shows height, or distance to the marker', 'lm1.toggle.att_transl': 'Four thrusters for sideways moves, or two', 'lm1.toggle.bal_cpl': 'Balanced pairs of thrusters. Off turns at half strength', 'lm1.toggle.prplnt_qty_mon': 'Which tank the fuel numbers show', 'lm1.toggle.prplnt_temp_press_mon': 'Which tank the pressure needles show', 'lm1.knob.helium_mon': 'What the helium number shows',
  'lm1.toggle.descent_he_reg_1': 'Helium that pushes fuel to the big engine. Close both and it fades', 'lm1.toggle.descent_he_reg_2': 'Helium that pushes fuel to the big engine. Close both and it fades', 'lm1.toggle.ascent_he_reg_1': 'Helium for the ascent engine. Close both and it fades', 'lm1.toggle.ascent_he_reg_2': 'Helium for the ascent engine. Close both and it fades',
  'lm2.toggle.rcs_main_sov_a': 'Fuel valve for thruster system A', 'lm2.toggle.rcs_main_sov_b': 'Fuel valve for thruster system B', 'lm2.toggle.rcs_crossfeed': 'Joins the two thruster tanks', 'lm2.toggle.rcs_sys_a_asc_feed_1': 'Runs thrusters A from the ascent tanks', 'lm2.toggle.rcs_sys_a_asc_feed_2': 'Runs thrusters A from the ascent tanks', 'lm2.toggle.rcs_sys_b_asc_feed_1': 'Runs thrusters B from the ascent tanks', 'lm2.toggle.rcs_sys_b_asc_feed_2': 'Runs thrusters B from the ascent tanks',
  'lm2.knob.glycol': 'Cooling pump. Off lets the cabin warm up', 'lm2.knob.suit_fan': 'The hum you hear', 'lm2.knob.o2_h2o_qty_mon': 'Which oxygen and water tank the needles show',
  'lm3.toggle.mode_control_pgns': 'Auto steers, Att hold keeps your heading, Off lets it tumble', 'lm3.toggle.mode_control_ags': 'The same choice for the backup computer', 'lm3.toggle.dead_band': 'How far off it may drift before the thrusters fix it', 'lm3.toggle.imu_cage': 'Locks the gyros. The ball stops meaning anything', 'lm3.toggle.attitude_control_pitch': 'Pulse gives small kicks, Dir fires with no damping', 'lm3.toggle.attitude_control_roll': 'Pulse gives small kicks, Dir fires with no damping', 'lm3.toggle.attitude_control_yaw': 'Pulse gives small kicks, Dir fires with no damping', 'lm3.toggle.des_eng_cmd_ovrd': 'Keeps the engine signal alive if its breaker is pulled', 'lm3.toggle.event_timer_cont': 'Stopwatch', 'lm3.toggle.event_timer_reset_count': 'Stopwatch to zero, or count up or down', 'lm3.toggle.event_timer_slew_min': 'Sets the stopwatch', 'lm3.toggle.event_timer_slew_sec': 'Sets the stopwatch', 'lm3.toggle.flood': 'Cabin lights', 'lm3.knob.flood_ovhd_fwd': 'Cabin light dimmer', 'lm3.toggle.exterior_ltg': 'Lights outside: docking lights, or the flashing beacon', 'lm3.knob.lamp_tone_test': 'Lights a row of lamps, or sounds the alarm', 'lm3.toggle.eng_gmbl': 'Engine tilt motors. Only the warning lamp reacts here', 'lm3.knob.rendezvous_radar': 'Leave it on LGC when landing. Apollo 11 didn’t', 'lm3.knob.radar_test_monitor': 'What the small signal needle shows',
  'lm4.toggle.ttca_transl_cdr': 'Allows sideways thrusters', 'lm4.raise.verb': 'Start of a command, like Verb 16 Noun 62', 'lm4.raise.noun': 'What to show', 'lm4.raise.entr': 'Run the command', 'lm4.raise.pro': 'Go ahead', 'lm4.raise.clr': 'Clear what you typed', 'lm4.raise.rset': 'Clear the warnings', 'lm4.raise.key_rel': 'Give the display back to the computer',
  'lm5.push.start': 'Light the engine', 'lm5.push.stop': 'Engine off', 'lm6.push.stop': 'Engine off', 'lm5.raise.x_transl': 'Hold for upward thrusters', 'lm5.toggle.mission_timer_cont': 'Mission clock', 'lm5.toggle.mission_timer_slew_hours': 'Sets the mission clock', 'lm5.toggle.mission_timer_slew_min': 'Sets the mission clock', 'lm5.toggle.mission_timer_slew_sec': 'Sets the mission clock', 'lm5.knob.anun_num': 'Number brightness', 'lm5.toggle.override_num': 'Numbers to full brightness', 'lm5.toggle.override_anun': 'Warning lamps to full brightness',
  'lm6.toggle.ags_status': 'Backup computer power', 'lm6.raise.read_out': 'Show an address: 337 height, 367 climb rate, 433 speed', 'lm6.raise.clr': 'Clear the backup keypad', 'lm6.raise.hold': 'Freeze the number',
  'lm8.toggle.master_arm': 'Arms the explosive bolts', 'lm8.toggle.stage': 'Cuts the legs loose. Needs Master Arm', 'lm8.toggle.he_press_ascent': 'Pressurises the ascent engine. Needs Master Arm', 'lm8.toggle.he_press_des_start': 'Pressurises the descent engine. Needs Master Arm', 'lm8.toggle.des_vent': 'Opens the way to vent the descent tanks. Needs Master Arm', 'lm8.toggle.des_fuel_vent': 'Vents the descent fuel pressure', 'lm8.toggle.des_oxid_vent': 'Vents the descent oxidizer pressure', 'lm8.wheel.master_vol': 'Cabin sound volume',
  'lm12.toggle.track_mode': 'Auto keeps the dish on Earth. Slew follows your two knobs', 'lm12.knob.s_band_antenna': 'Which antenna talks to Earth', 'lm12.knob.s_band_pitch': 'Aims the dish up and down in Slew', 'lm12.knob.s_band_yaw': 'Aims the dish left and right in Slew', 'lm12.toggle.s_band_xmtr_rcvr': 'Radio to Earth', 'lm12.toggle.s_band_range': 'Cwea Enable turns on the lost signal warning',
  'lm14.toggle.inverter': 'Makes AC for the numbers, tapes and balls', 'lm14.toggle.des_bats': 'Connects the batteries in the descent stage', 'lm14.knob.power_temp_mon': 'What the volt and amp needles show', 'lm_hatch_handle': 'Unlocks the front hatch', 'lm_forward_hatch.001': 'Front hatch. Turn the handle first', 'lm_overhead_hatch': 'Top hatch'
};
WHAT['lm14.toggle.ed_volts'] = 'Checks the explosives battery, with the meter knob on ED'; WHAT['lm12.toggle.tape_recorder'] = 'Only its flag reacts here'; for (const i of [1, 2, 3, 4]) WHAT['lm3.toggle.rcs_heater_quad_' + i] = 'Thruster heater. Only the warning lamp reacts here';
for (const b of ['lmp_bat_1_hi_v', 'lmp_bat_1_lo_v', 'lmp_bat_2', 'cdr_bat_3', 'cdr_bat_4_hi_v', 'cdr_bat_4_lo_v', 'lunar_bat_lmp', 'lunar_bat_cdr']) WHAT['lm14.toggle.' + b] = 'Descent stage battery';
for (const b of ['bat_5_normal_lmp_feed', 'bat_5_back_up_cdr_feed', 'bat_6_normal_cdr_feed', 'bat_6_back_up_lmp_feed']) WHAT['lm14.toggle.' + b] = 'Cabin battery, for after the legs are gone';
const BREAK = {
  'lm16_2.eng_arm': 'Engine arm circuit', 'lm11_3.stab_cont_eng_cont': 'Engine on signal', 'lm11_3.deca_pwr': 'Descent engine electronics', 'lm11_3.abort_stage': 'Abort Stage button, left side', 'lm16_2.abort_stage': 'Abort Stage button, right side', 'lm11_3.atca_pgns': 'Main computer to thrusters', 'lm16_2.atca_ags': 'Backup computer to thrusters', 'lm11_3.att_dir_cont': 'Direct thruster control', 'lm11_4.pgns_lgc_dsky': 'Main computer', 'lm11_4.imu_opr': 'Gyro platform', 'lm11_4.ldg_rdr': 'Landing radar', 'lm11_3.ldg_rdr': 'Landing radar', 'lm16_2.aea': 'Backup computer', 'lm16_2.asa': 'Backup gyros',
  'lm11_2.cdr_x_pntr': 'Cross pointers, left', 'lm16_1.disp_se_pntr': 'Cross pointers, right', 'lm11_2.cdr_fdai': 'Attitude ball, left', 'lm11_1.se_fdai': 'Attitude ball, right', 'lm11_2.mission_timer': 'Mission clock', 'lm16_1.flt_event_timer_se_fdai': 'Stopwatch', 'lm11_2.thrust': 'Thrust needles', 'lm11_2.rng_rng_rt_alt_alt_rt': 'Altitude tape', 'lm11_1.num_ltg': 'Number lights', 'lm16_1.pqgs_disp': 'Fuel numbers', 'lm16_1.temp_press_disp_flags': 'Pressure needles and flags',
  'lm16_2.cwea': 'All warning lamps', 'lm16_2.master_alarm': 'Master alarm', 'lm16_2.ed_logic_pwr_b': 'Explosive bolts, system B', 'lm11_3.logic_pwr_a': 'Explosive bolts, system A', 'lm11_4.suit_fan_1': 'Suit fan 1', 'lm16_3.suit_fan_2': 'Suit fan 2', 'lm11_4.glycol_pump_1': 'Cooling pump 1', 'lm16_3.glycol_pump': 'Cooling pump 2', 'lm11_5.inv_1': 'Inverter 1', 'lm16_4.inv_2': 'Inverter 2', 'lm16_3.prim_s_bd_xmtr_rcvr': 'Earth radio', 'lm11_4.sec_s_bd_xmtr_rcvr': 'Backup Earth radio', 'lm16_4.s_bd_ant': 'Dish motors', 'lm16_2.flood': 'Cabin lights', 'lm16_2.track': 'Flashing beacon', 'lm11_2.main_sov': 'Fuel valves, system A', 'lm16_1.main_sov': 'Fuel valves, system B', 'lm11_1.deca_gmbl': 'Engine tilt motors (warning lamp only)', 'lm11_2.asc_feed_1': 'Ascent feed valve A1', 'lm11_2.asc_feed_2': 'Ascent feed valve A2', 'lm16_1.asc_feed_1': 'Ascent feed valve B1', 'lm16_1.asc_feed_2': 'Ascent feed valve B2', 'lm16_1.crsfd': 'Crossfeed valve', 'lm16_1.asc_he_reg': 'Ascent helium valves', 'lm11_5.propul_des_he_reg_vent': 'Descent helium and vent valves', 'lm11_5.cross_tie_bal_loads': 'Shares power between the two sides', 'lm16_4.bal_loads': 'Shares power between the two sides', 'lm11_5.bus': 'Shares power between the two sides', 'lm16_4.cross_tie_bus': 'Shares power between the two sides'
};
const TCA = { a: ['lm11_2.quad_1_tca', 'lm11_2.quad_2_tca', 'lm11_2.quad_3_tca', 'lm11_2.quad_4_tca'], b: ['lm16_1.quad_1_tca', 'lm16_1.quad_2_tca', 'lm16_1.sys_rcs_b_quad_3_tca', 'lm16_1.b_quad_4_tca'] };
for (const s of 'ab') TCA[s].forEach((n, i) => { BREAK[n] = `Thrusters ${s.toUpperCase()}, corner ${i + 1}`; WHAT[`lm2.toggle.lgc_thruster_sys_${s}_quad_${i + 1}`] = `Thrusters ${s.toUpperCase()}, corner ${i + 1}`; });
for (const k in BREAK) WHAT[k.replace('.', '.breaker.')] = 'Breaker: ' + BREAK[k];
for (const d of '0123456789') { WHAT['lm4.raise.' + d] = 'Main computer keypad'; WHAT['lm6.raise.' + d] = 'Backup computer keypad'; }
export { WHAT };

const pad = (v, n) => String(Math.min(Math.abs(Math.round(v)), 10 ** n - 1)).padStart(n, '0'), sg = v => (v < 0 ? '-' : '+') + pad(v, 5), FT = 3.28084, D = 57.29578;
export class Systems {
  constructor(S) {
    this.S = S; this.info = {}; this.sfx = {};
    for (const [id, kind, pos, start] of LIST) {
      const c = { id, kind, name: id.replace(/\.001$/, '').replace(/^lm_/, '').split('.').pop().replace(/_/g, ' '), what: WHAT[id] };
      if (kind === 'toggle') { c.pos = pos; c.def = start; const L = pos.map(p => p[1]); c.spring = L.includes('NEUTRAL') ? [1, -1] : L.includes('FIRE') ? [1] : /reset_count|stage_relay/.test(id) ? [1] : /mission_timer_cont/.test(id) ? [-1] : null; c.rest = L.includes('FIRE') ? -1 : L.includes('NEUTRAL') || !/stage_relay/.test(id) ? 0 : -1; }
      if (kind === 'rotary') { c.pos = pos; c.turn = pos.length === 2 && pos[0][1] === 'DIM'; const i = pos.findIndex(p => p[0] === start); c.def = c.turn ? .5 : Math.max(0, i); }
      if (kind === 'thumbwheel') { c.turn = true; c.def = .6; } if (kind === 'breaker') c.def = 1; if (kind === 'button') { c.def = 0; c.travel = pos; } if (kind === 'light' && /master_alarm/.test(id)) { c.kind = 'button'; c.def = 0; c.travel = -.002; }
      if (kind === 'hinge' || kind === 'lever') { c.def = 0; c.axis = pos; c.range = start; } if (c.kind === 'flag' || c.kind === 'light') { c.passive = true; }
      this.info[id] = c;
    }
    this.sw = {}; this.reset();
  }
  reset() {
    for (const id in this.info) { const c = this.info[id]; if (!c.passive) this.sw[id] = FLIGHT[id] ?? c.def; }
    this.on = { sovA: 1, sovB: 1, cross: 0, fa1: 0, fa2: 0, fb1: 0, fb2: 0, dr1: 1, dr2: 0, ar1: 1, ar2: 1, dfv: 0, dov: 0, desBats: 1, l1h: 1, l1l: 0, l2: 1, c3: 1, c4h: 1, c4l: 0, lunL: 0, lunC: 0, b5n: 0, b5b: 0, b6n: 0, b6b: 0 };
    this.lamp = {}; this.seen = {}; this.alarm = false; this.test = 0; this.warm = 0; this.pD = 1; this.pA = 0; this.ventArm = false; this.rcsA = 1; this.rcsB = 1; this.o2 = 1; this.cabin = 4.8; this.quiet = 1; this.clock = null; this.clockAt = null; this.ev = 0; this.ant = [120, 0]; this.stopped = false; this.wasThr = false; this.wasAuto = false; this.lastAuto = null; this.stage0 = this.S.stage; this.manual = false; this.tick = 0;
    this.d = { v: null, n: null, entry: null, buf: '', wait: 0, err: false, restart: 0, code: '', alarms: 0, next: 20, test: 0 }; this.ags = { addr: '', data: '', hold: false, show: '' }; this.S.eng = 1; this.S.jets = 1; this.S.shove = 1; this.S.stab = true; this.S.axis = [0, 0, 0]; this.S.band = 0; this.S.jetT = 0; this.S.rcsExtra = 0; this.compute();
    if (this.S.stage !== 'full') this.ascent();
  }
  save() { return { sw: { ...this.sw }, on: { ...this.on }, pD: this.pD, pA: this.pA, rcsA: this.rcsA, rcsB: this.rcsB }; }
  load(o) { if (!o) return; Object.assign(this.sw, o.sw); Object.assign(this.on, o.on); for (const k of ['pD', 'pA', 'rcsA', 'rcsB']) if (isFinite(o[k])) this[k] = o[k]; this.stage0 = this.S.stage; this.quiet = 1; }
  note(t) { this.S.say('note', t); }
  v(id) { return this.sw[id]; }
  cb(n) { return !!this.sw[n.replace('.', '.breaker.')] && (n.startsWith('lm11') ? this.cdr : this.lmp); }
  label(id) {
    const c = this.info[id], v = this.sw[id]; if (c.kind === 'toggle') return c.pos.find(p => p[0] === v)?.[1] ?? ''; if (c.kind === 'breaker') return v ? 'IN' : 'PULLED'; if (c.turn) return Math.round(v * 100) + '%'; if (c.kind === 'rotary') return c.pos[v][1]; if (c.kind === 'hinge') return v ? 'OPEN' : 'SHUT'; if (c.kind === 'lever') return v ? 'UNLOCKED' : 'LOCKED'; return '';
  }
  // way: +1 up or clockwise, -1 the other way, 0 = just flip it. Returns true for controls that spring back when let go
  press(id, way = 0) {
    const c = this.info[id]; if (!c || c.passive) return false; const was = this.sw[id];
    if (c.kind === 'button') { this.sw[id] = 1; this.act(id, 1); return true; }
    if (c.kind === 'toggle') {
      const P0 = c.pos.map(p => p[0]).sort((a, b) => a - b), i = P0.indexOf(was); let v = P0.length === 2 ? P0[1 - i] : P0[P.clamp(i + (way || 1), 0, P0.length - 1)]; this.sw[id] = v; if (v !== was) this.act(id, v); return !!c.spring?.includes(v);
    }
    let v = was; if (c.turn) v = P.clamp(was + (way || 1) * .1, 0, 1); else if (c.kind === 'rotary') v = P.clamp(was + (way || 1), 0, c.pos.length - 1); else v = was ? 0 : 1;
    if (id.startsWith('lm_forward_hatch') && v && !this.sw.lm_hatch_handle) { this.note('Turn the hatch handle first'); return false; } if (id === 'lm_hatch_handle' && this.sw['lm_forward_hatch.001']) return false;
    this.sw[id] = v; if (v !== was) this.act(id, v); return false;
  }
  release(id) { const c = this.info[id]; if (!c) return; if (c.kind === 'button') { this.sw[id] = 0; if (id === 'lm5.raise.x_transl') this.S.rcsExtra = 0; } else if (c.spring?.includes(this.sw[id])) this.sw[id] = c.rest; }

  // ------------------------------------------------------------------------------------------------ things that happen on a press
  act(id, v) {
    const S = this.S, on = this.on, key = id.slice(id.indexOf('.', 4) + 1), pn = id.split('.')[0], open = v === 1;
    const latch = { 'rcs_main_sov_a': ['sovA', 'lm11_2.main_sov'], 'rcs_main_sov_b': ['sovB', 'lm16_1.main_sov'], 'rcs_crossfeed': ['cross', 'lm16_1.crsfd'], 'rcs_sys_a_asc_feed_1': ['fa1', 'lm11_2.asc_feed_1'], 'rcs_sys_a_asc_feed_2': ['fa2', 'lm11_2.asc_feed_2'], 'rcs_sys_b_asc_feed_1': ['fb1', 'lm16_1.asc_feed_1'], 'rcs_sys_b_asc_feed_2': ['fb2', 'lm16_1.asc_feed_2'], 'descent_he_reg_1': ['dr1', 'lm11_5.propul_des_he_reg_vent'], 'descent_he_reg_2': ['dr2', 'lm11_5.propul_des_he_reg_vent'], 'ascent_he_reg_1': ['ar1', 'lm16_1.asc_he_reg'], 'ascent_he_reg_2': ['ar2', 'lm16_1.asc_he_reg'], 'des_fuel_vent': ['dfv', 'lm11_5.propul_des_he_reg_vent'], 'des_oxid_vent': ['dov', 'lm11_5.propul_des_he_reg_vent'], 'lmp_bat_1_hi_v': ['l1h'], 'lmp_bat_1_lo_v': ['l1l'], 'lmp_bat_2': ['l2'], 'cdr_bat_3': ['c3'], 'cdr_bat_4_hi_v': ['c4h'], 'cdr_bat_4_lo_v': ['c4l'], 'lunar_bat_lmp': ['lunL'], 'lunar_bat_cdr': ['lunC'], 'bat_5_normal_lmp_feed': ['b5n'], 'bat_5_back_up_cdr_feed': ['b5b'], 'bat_6_normal_cdr_feed': ['b6n'], 'bat_6_back_up_lmp_feed': ['b6b'], 'des_bats': ['desBats'] }[id.split('.').pop()];
    if (latch && id.includes('.toggle.') && v) { if (latch[1] && !this.cb(latch[1])) this.note('No power to that valve: its breaker is out'); else on[latch[0]] = open ? 1 : 0; this.compute(); return; }
    if (id === 'lm1.toggle.thr_cont') { if (v === -1) { if (S.auto) { S.auto = false; S.sas = 'hold'; } S.hover = null; } else if (!S.auto && !S.landed && !S.dead) { S.hover = Math.round(P.clamp(S.look().vs, -20, 20)); S.sas = 'up'; S.hold = null; } }
    if (id === 'lm3.toggle.mode_control_pgns' && this.pgns || id === 'lm3.toggle.mode_control_ags' && !this.pgns) { S.auto = false; S.hold = null; const L = S.look(); S.sas = v === -1 ? 'off' : v === 0 ? 'hold' : this.lastAuto || (L.b.name === 'moon' && L.sea < 45000 ? 'up' : 'prograde'); }
    if (id === 'lm5.push.stop' || id === 'lm6.push.stop') { S.auto = false; S.hover = null; S.throttle = 0; this.stopped = true; if (S.sas === 'off' && !S.landed) S.sas = 'hold'; }
    if (id === 'lm5.push.start') { S.auto = false; this.compute(); this.power(0); if (S.eng <= 0) this.note('No start: ' + this.why); else { S.hover = null; S.throttle = Math.max(S.throttle, S.stage === 'full' ? .1 : 1); } }
    if (id === 'lm5.raise.x_transl') S.rcsExtra = 1;
    if (id.endsWith('.master_alarm')) this.alarm = false;
    if (id === 'lm1.push.abort') { if (S.dead) return; if (S.landed) { this.note('On the ground, use Abort Stage'); return; } S.auto = false; S.hover = null; S.sas = 'up'; S.hold = null; S.throttle = 1; if (S.stage === 'full') this.sw['lm1.toggle.eng_arm'] = -1; this.note('Abort: upright, full throttle'); }
    if (id === 'lm1.raise.abort_stage') { if (S.stage !== 'full' || S.dead) return; if (!this.cb('lm11_3.abort_stage') && !this.cb('lm16_2.abort_stage')) { this.note('Both Abort Stage breakers are out'); return; } S.stageOff(); S.sas = 'up'; S.hold = null; }
    if (pn === 'lm8' && v === 1 && /^lm8\.toggle\.(stage|he_press_ascent|he_press_des_start|he_press_rcs|des_vent|ldg_gear_deploy|des_prplnt_isol_vlv)$/.test(id)) {
      if (this.v('lm8.toggle.master_arm') !== 1) { this.note('Nothing happens: Master Arm is off'); return; } if (!this.cb('lm11_3.logic_pwr_a') && !this.cb('lm16_2.ed_logic_pwr_b')) { this.note('Nothing happens: both logic power breakers are out'); return; }
      this.sfx.bang?.(); if (id.endsWith('ascent') && this.pA < 1) { this.pA = 1; this.note('Ascent tanks pressurised'); } if (id.endsWith('des_start')) { if (!this.ventArm) this.pD = 1; this.note('Descent tanks pressurised'); } if (id.endsWith('des_vent')) { this.ventArm = true; this.note('Vent line open. The two vent switches work now'); } if (id.endsWith('gear_deploy')) this.note('The legs are already down');
      if (id.endsWith('.stage') && S.stage === 'full' && !S.dead) { const ready = this.v('lm1.toggle.eng_arm') === 1 && this.pA > .5; if (S.landed && !ready) { this.note(this.pA > .5 ? 'Set Eng Arm to ASC first, or the cabin just drops' : 'Fire He Press Ascent first, or the cabin just drops'); return; } this.manual = true; S.stageOff(); if (!ready) S.throttle = 0; }
    }
    if (id === 'lm5.toggle.mission_timer_cont' && v === -1) { this.clock = 0; }
    const slew = { mission_timer_slew_hours: 3600, mission_timer_slew_min: 60, mission_timer_slew_sec: 1 }[key.split('.').pop()]; if (slew && v) this.clock = Math.max(0, (this.clock ?? S.t) + slew * (v === 1 ? 10 : 1));
    if (id === 'lm3.toggle.event_timer_reset_count' && v === 1) this.ev = 0; if (id === 'lm3.toggle.event_timer_slew_min' && v) this.ev = (this.ev + (v === 1 ? 600 : 60)) % 3600; if (id === 'lm3.toggle.event_timer_slew_sec' && v) this.ev = (this.ev + (v === 1 ? 10 : 1)) % 3600;
    if (id === 'lm3.knob.lamp_tone_test' && v === 1) this.sfx.tone?.();
    if (pn === 'lm4' && id.includes('.raise.')) this.dsky(id.slice(10)); if (pn === 'lm6' && id.includes('.raise.')) this.deda(id.slice(10));
    this.compute();
  }
  ascent() { const on = this.on; on.b5n = on.b6n = 1; on.desBats = 0; if (!this.manual) { this.sw['lm1.toggle.eng_arm'] = 1; this.pA = 1; } this.sw['lm1.toggle.prplnt_temp_press_mon'] = 1; }

  // ------------------------------------------------------------------------------------------------ the main computer's keypad
  dsky(k) {
    const d = this.d, S = this.S; if (!this.lgc) return; const err = () => { d.err = true; };
    if (k === 'rset') { d.err = false; d.restart = 0; d.code = ''; return; } if (k === 'key_rel') { d.v = d.n = d.entry = null; d.buf = ''; return; } if (k === 'clr') { d.buf = ''; return; }
    if (k === 'pro') { if (d.wait) { d.wait = 0; S.plan = null; S.hover = null; S.auto = true; this.note('Program 63: the computer is landing'); } else err(); return; }
    if (k === 'verb' || k === 'noun') { if (!d.v && !d.entry) { const o = this.own(S.look()); d.v = o.v; d.n = o.n; } d.entry = k; d.buf = ''; return; }
    if (/^\d$/.test(k)) { if (!d.entry) return err(); if (d.buf.length < 2) d.buf += k; if (d.buf.length === 2) { if (d.entry === 'verb') d.v = d.buf; if (d.entry === 'noun') d.n = d.buf; } return; }
    if (k !== 'entr') return err();
    if (d.entry === 'prog') { const p = d.buf; d.entry = null; d.buf = ''; d.v = d.n = null; return this.program(p); }
    if (d.entry && d.buf.length === 1) return err(); d.entry = null; d.buf = '';
    if (d.v === '37') { d.entry = 'prog'; return; } if (d.v === '35') { d.test = 5; d.v = d.n = null; return; } if (d.v === '34') { d.v = d.n = null; return this.program('00'); } if (d.v === '69') { d.restart = 1; d.v = d.n = null; d.wait = 0; this.rs = this.tick + 1.5; return; } if (d.v === '82') { d.v = '16'; d.n = '44'; return; }
    if (!/^(01|02|03|04|05|06|16)$/.test(d.v || '') || !this.read(d.n, S.look())) { err(); d.v = d.n = null; }
  }
  program(p) {
    const S = this.S, L = S.look(), low = L.b.name === 'moon' && L.sea < 30000 && !S.landed && !S.dead; this.d.wait = 0;
    if (p === '00') { S.auto = false; S.hover = null; S.sas = 'hold'; S.hold = null; return; }
    if (p === '63') { if (!low || S.stage !== 'full') { this.d.err = true; this.note('Program 63 only runs below 30 km at the Moon, with the legs on'); return; } this.d.wait = 1; this.note('Ready to land. Press PRO to go'); return; }
    if (p === '66') { if (!low) { this.d.err = true; return; } S.auto = false; S.hover = Math.round(P.clamp(L.vs, -20, 20)); S.sas = 'up'; S.hold = null; return; }
    this.d.err = true; this.note('This computer knows programs 00, 63 and 66');
  }
  own(L) { const low = L.b.name === 'moon' && L.sea < 45000; return { v: this.d.code ? '05' : '16', n: this.d.code ? '09' : low ? '60' : '44' }; }
  prog(L) { const S = this.S; if (this.d.wait) return '63'; if (S.landed) return '68'; if (!(L.b.name === 'moon' && L.sea < 45000)) return '00'; return S.stage !== 'full' ? '12' : S.auto ? L.alt > 2300 ? '63' : L.alt > 160 ? '64' : '65' : S.hover !== null ? '66' : L.alt > 2300 ? '63' : '67'; }
  read(n, L) {
    const S = this.S, f = S.level(L), t = Math.max(0, this.clock ?? S.t), ll = () => [Math.asin(P.clamp(L.body[1], -1, 1)) * D, Math.atan2(-L.body[2], L.body[0]) * D];
    const c = Math.acos(P.clamp(P.dot(L.body, S.site), -1, 1)) * P.RM, far = L.b.name === 'moon' ? c : 0;
    switch (n) {
      case '09': return [this.d.code ? ' ' + this.d.code.padStart(5, '0') : ' 00000', ' 00000', ' 00000'];
      case '36': case '65': return [sg(Math.floor(t / 3600)), sg(Math.floor(t / 60) % 60), sg((t % 60) * 100)];
      case '43': { const [a, b] = ll(); return [sg(a * 100), sg(b * 100), sg(L.alt / 185.2)]; }
      case '44': return [sg(L.ap === Infinity ? 99999 : L.ap / 185.2), sg(L.pe / 185.2), sg(Math.min(L.period, 6e6) / 60)];
      case '60': return [sg(P.dot(L.hv, f) * FT * 10), sg(L.vs * FT * 10), sg(L.alt * FT)];
      case '62': return [sg(P.len(L.vO) * FT), sg(L.vs * FT), sg(L.alt / 185.2)];
      case '68': return [sg(far / 185.2), sg(L.hs > 1 ? far / L.hs : 0), sg(L.alt * FT)];
      case '92': return [sg(S.throttle * 100), sg(L.vs * FT * 10), sg(L.alt * FT)];
    } return null;
  }
  dskyFace(L, now) {
    const d = this.d; if (!this.lgc || !this.nums) return { prog: '  ', verb: '  ', noun: '  ', r: ['      ', '      ', '      '] }; if (d.test > 0) return { prog: '88', verb: '88', noun: '88', r: ['+88888', '+88888', '+88888'] }; if (this.tick < (this.rs ?? 0)) return { prog: '  ', verb: '  ', noun: '  ', r: ['      ', '      ', '      '] };
    const o = d.v || d.entry ? d : this.own(L), typed = d.buf.padEnd(2, ' '), blink = d.wait && now % 1 > .6; let prog = this.prog(L), verb = o.v || '  ', noun = o.n || '  ';
    if (d.wait) { verb = blink ? '  ' : '99'; noun = blink ? '  ' : '62'; } if (d.entry === 'verb') verb = typed; if (d.entry === 'noun') noun = typed; if (d.entry === 'prog') { verb = '37'; noun = typed; } const shown = d.wait ? '62' : d.entry ? this.own(L).n : o.n; return { prog, verb, noun, r: (this.read(shown, L) || ['      ', '      ', '      ']) };
  }
  deda(k) {
    const a = this.ags; if (!this.agsOn) return; if (/^\d$/.test(k)) { if (a.addr.length < 3) a.addr += k; return; } if (k === 'clr') { a.addr = a.data = a.show = ''; a.hold = false; } if (k === 'hold') a.hold = !a.hold;
    if (k === 'read_out') { if (/^(337|367|433)$/.test(a.addr)) { a.show = a.addr; a.hold = false; } else { a.show = ''; this.note('The backup knows addresses 337, 367 and 433'); } }
  }

  // ------------------------------------------------------------------------------------------------ power, valves and computers
  compute() {
    const S = this.S, on = this.on, b = n => !!this.sw[n.replace('.', '.breaker.')], des = S.stage === 'full' && on.desBats;
    let c = des && (on.c3 || on.c4h || on.c4l || on.lunC) || on.b5b || on.b6n, l = des && (on.l1h || on.l1l || on.l2 || on.lunL) || on.b5n || on.b6b; const tie = b('lm11_5.cross_tie_bal_loads') && b('lm16_4.bal_loads') || b('lm11_5.bus') && b('lm16_4.cross_tie_bus'); this.ownC = !!c; this.ownL = !!l; if (tie) c = l = c || l; this.cdr = !!c; this.lmp = !!l;
    const inv = this.v('lm14.toggle.inverter'); this.ac = inv === 0 ? this.cb('lm11_5.inv_1') : inv === 1 ? this.cb('lm16_4.inv_2') : false; this.nums = this.ac && this.cb('lm11_1.num_ltg'); this.lgc = this.cb('lm11_4.pgns_lgc_dsky'); this.imu = this.cb('lm11_4.imu_opr') && this.v('lm3.toggle.imu_cage') !== 1; this.agsOn = this.v('lm6.toggle.ags_status') === 1 && this.cb('lm16_2.aea') && this.cb('lm16_2.asa');
    this.pgns = this.v('lm1.toggle.guid_cont') === 1; this.steer = this.pgns ? this.lgc && this.imu && this.cb('lm11_3.atca_pgns') : this.agsOn && this.cb('lm16_2.atca_ags'); this.land = this.pgns && this.steer;
    const mv = { a: (on.sovA || on.cross && on.sovB) && this.rcsA > 0 || on.fa1 && on.fa2, b: (on.sovB || on.cross && on.sovA) && this.rcsB > 0 || on.fb1 && on.fb2 }; let n = 0; for (const s of 'ab') for (let i = 1; i < 5; i++) if (mv[s] && this.v(`lm2.toggle.lgc_thruster_sys_${s}_quad_${i}`) === 1 && this.cb(TCA[s][i - 1])) n++;
    this.quads = n; S.jets = n / 8 * (this.v('lm1.toggle.bal_cpl') === 1 ? 1 : .5); S.shove = n / 8 * (this.v('lm1.toggle.att_transl') === 1 ? 1 : .5) * (this.v('lm4.toggle.ttca_transl_cdr') === 1 ? 1 : 0); S.quads8 = n / 8;
    S.stab = !!this.steer; if (!S.stab && !this.cb('lm11_3.att_dir_cont')) S.jets = 0; S.axis = ['pitch', 'yaw', 'roll'].map(a => 1 - this.v('lm3.toggle.attitude_control_' + a)); S.band = this.v('lm3.toggle.dead_band') === 1 ? .087 : 0;
  }
  power(dt) {                                      // can the engine fire, how hard, and if not, why
    const S = this.S, on = this.on, full = S.stage === 'full', arm = this.v('lm1.toggle.eng_arm'), burn = S.throttle > 0 && S.eng > 0 && S.fuel > 0 ? S.throttle : 0;
    if (full) { if (this.ventArm && (on.dfv || on.dov)) this.pD = Math.max(0, this.pD - dt * .12); else if (on.dr1 || on.dr2) this.pD = Math.min(1, this.pD + (this.ventArm && this.pD < .2 ? 0 : dt * .4)); else this.pD = Math.max(0, this.pD - dt * burn / 18); }
    else if (this.pA > 0) this.pA = on.ar1 || on.ar2 ? Math.min(1, this.pA + dt * .4) : Math.max(.02, this.pA - dt * burn / 25);
    const p = full ? this.pD : this.pA; this.why = arm === 0 ? 'Eng Arm is off' : (arm === -1) !== full ? `Eng Arm is on ${full ? 'ASC, but the legs are still on' : 'DES, but the legs are gone'}` : !this.cb('lm16_2.eng_arm') ? this.lmp ? 'the Eng Arm breaker is out' : 'no electrical power' : !this.cb('lm11_3.stab_cont_eng_cont') && this.v('lm3.toggle.des_eng_cmd_ovrd') !== 1 ? 'the Eng Cont breaker is out' : full && !this.cb('lm11_3.deca_pwr') ? 'the Deca Pwr breaker is out' : p < .15 ? full ? 'the tanks have no pressure' : 'the ascent tanks aren’t pressurised' : '';
    S.eng = this.why ? 0 : Math.min(1, p / .85);
  }

  update(dt, L, sim = dt) {
    const S = this.S, sw = this.sw; this.tick += dt; if (S.dead) return;
    if (S.stage !== this.stage0) { this.stage0 = S.stage; if (S.stage !== 'full') this.ascent(); this.manual = false; }
    this.compute(); this.power(sim);
    // the on-screen buttons and these switches are the same thing, so they follow each other
    if (S.sas !== 'off' && S.sas !== 'hold') this.lastAuto = S.sas; sw['lm1.toggle.thr_cont'] = S.auto || S.hover !== null ? 1 : -1; const mc = this.pgns ? 'lm3.toggle.mode_control_pgns' : 'lm3.toggle.mode_control_ags'; sw[mc] = S.auto || !['off', 'hold'].includes(S.sas) ? 1 : S.sas === 'hold' ? 0 : -1;
    if ((S.auto || S.hover !== null) && (!this.land || S.eng <= 0 || S.jets <= 0)) { const w = S.eng <= 0 ? this.why : S.jets <= 0 ? 'the thrusters are off' : !this.pgns ? 'the backup computer can’t fly it' : 'the main computer is out'; this.note((S.auto ? 'Auto-land' : 'Hover') + ' dropped out: ' + w); if (S.auto) S.sas = 'hold'; S.auto = false; S.hover = null; S.throttle = S.eng > 0 ? S.throttle : 0; }
    else if (S.throttle > 0 && S.eng <= 0 && !this.wasThr) this.note('No thrust: ' + this.why); this.wasThr = S.throttle > 0 && S.eng <= 0; if (S.throttle > 0) this.stopped = false;
    // thruster propellant
    if (S.jetT > 0) { const kg = S.jetT; S.jetT = 0; const lim = S.cheat.fuel ? .25 : 0, on = this.on, a = on.sovA || on.cross, b = on.sovB || on.cross, asc = on.fa1 && on.fa2 || on.fb1 && on.fb2; if (asc) S.fuelA = Math.max(0, S.fuelA - kg); else { const k = kg / 143 / Math.max(1, !!a + !!b); if (a) this.rcsA = Math.max(Math.min(this.rcsA, lim), this.rcsA - k); if (b) this.rcsB = Math.max(Math.min(this.rcsB, lim), this.rcsB - k); if (this.rcsA + this.rcsB <= 0 && !this.dry) { this.dry = true; this.note('Thruster fuel gone. Refuel is in Cheats'); } } } else if (this.rcsA > 0) this.dry = false;
    // clocks
    const mt = sw['lm5.toggle.mission_timer_cont']; if (mt === 1 && this.cb('lm11_2.mission_timer')) { if (this.clock !== null) this.clock += sim; } else if (this.clock === null) this.clock = Math.max(0, S.t); if (sw['lm3.toggle.event_timer_cont'] === 1 && this.cb('lm16_1.flt_event_timer_se_fdai')) this.ev = (this.ev + sim * (sw['lm3.toggle.event_timer_reset_count'] === -1 ? -1 : 1) + 3600) % 3600;
    // cabin
    const fan = sw['lm2.knob.suit_fan'], gl = sw['lm2.knob.glycol'], air = L.b.name === 'earth' && L.sea < 4000 ? 14.7 : 0, open = sw['lm_forward_hatch.001'] || sw.lm_overhead_hatch; this.fan = fan === 1 ? this.cb('lm11_4.suit_fan_1') : fan === 2 ? this.cb('lm16_3.suit_fan_2') : false; this.pump = gl === 1 ? this.cb('lm11_4.glycol_pump_1') : gl === 2 ? this.cb('lm16_3.glycol_pump') : gl === 0;
    this.cabin += (open ? air - this.cabin : 4.8 - this.cabin) * Math.min(1, dt * (open ? 1.2 : .12)); this.warm = P.clamp(this.warm + sim * (this.pump ? -.01 : .004), 0, 1);
    this.dish(dt, L); this.radar = this.cb('lm11_4.ldg_rdr') && this.cb('lm11_3.ldg_rdr') && L.b.name === 'moon' && L.alt < 12200 && P.dot(P.qrot(S.q, [0, 1, 0]), L.up) > .6;
    // 1202: with the rendezvous radar knob off LGC the landing computer runs out of time, as on Apollo 11
    const d = this.d; if (d.test > 0) d.test -= dt; if (S.auto && sw['lm3.knob.rendezvous_radar'] !== 2) { if ((d.next -= dt) < 0) { d.next = 25 + 20 * Math.random(); d.code = Math.random() < .75 ? '1202' : '1201'; d.v = d.n = d.entry = null; this.note(`Program alarm ${d.code}. Press RSET, or put the Rendezvous Radar knob back on LGC`); this.sfx.tone?.(); } } if (d.wait && (L.sea > 30000 || S.landed || S.auto)) d.wait = 0;
    const a = this.ags; if (!this.agsOn) { a.show = a.addr = a.data = ''; } else if (a.show && !a.hold) a.data = a.show === '337' ? sg(L.alt * FT / 10) : a.show === '367' ? sg(L.vs * FT * 10) : sg(P.len(L.vO) * FT);
    this.lamps(L, dt);
  }
  dish(dt, L) {
    const S = this.S, sw = this.sw, to = P.qrot(P.qconj(S.q), P.unit(P.sub(P.bodyAt(S.t, 'earth').p, S.p))), R = D, yaw = Math.asin(P.clamp(to[0], -1, 1)) * R; let pitch = Math.atan2(to[1], -to[2]) * R; if (pitch < -90) pitch += 360; const lim = pitch >= -75 && pitch <= 255 && Math.abs(yaw) <= 75, mode = sw['lm12.toggle.track_mode'], move = this.cb('lm16_4.s_bd_ant');
    const b = P.bodyAt(S.t, 'moon'), r = P.sub(S.p, b.p), e = P.unit(P.sub(P.bodyAt(S.t, 'earth').p, S.p)), along = -P.dot(r, e), hid = along > 0 && P.len(P.add(r, e, along)) < P.RM; const num = id => +this.info[id].pos[sw[id]][1], goal = mode === 1 ? lim ? [pitch, yaw] : null : mode === -1 ? [num('lm12.knob.s_band_pitch'), num('lm12.knob.s_band_yaw')] : null;
    if (goal && move) for (const i of [0, 1]) this.ant[i] += P.clamp(goal[i] - this.ant[i], -40 * dt, 40 * dt); const p = this.ant[0] / R, y = this.ant[1] / R, dir = [Math.sin(y), Math.cos(y) * Math.sin(p), -Math.cos(y) * Math.cos(p)], w = sw['lm12.knob.s_band_antenna'], prim = sw['lm12.toggle.s_band_xmtr_rcvr'], radio = prim === 1 ? this.cb('lm16_3.prim_s_bd_xmtr_rcvr') : prim === -1 ? this.cb('lm11_4.sec_s_bd_xmtr_rcvr') : false;
    const near = L.b.name === 'earth' && P.len(L.r) < 2e7; this.signal = !radio || hid ? 0 : w === 2 ? 4.4 * Math.max(0, P.dot(dir, to)) ** 14 : w === 3 ? 0 : Math.max(0, (w === 0 ? -to[2] : to[2])) * (near ? 3 : 1.3);
  }
  lamps(L, dt) {
    const S = this.S, sw = this.sw, on = this.on, full = S.stage === 'full', cw = this.cb('lm16_2.cwea'), k = {}, q = (s, i) => sw[`lm2.toggle.lgc_thruster_sys_${s}_quad_${i}`] === 1; const w1 = n => 'lm1.window.' + n, w2 = n => 'lm2.window.' + n, w4 = n => 'lm4.window.' + n;
    if (cw) {
      k[w1('des_reg')] = full && this.pD < .7; k[w1('des_qty')] = full && S.fuelFrac < .056 && S.throttle > 0; k[w1('asc_press')] = !full && this.pA < .7; k[w1('ces_ac')] = !this.ac; k[w1('ces_dc')] = !this.cb('lm11_3.atca_pgns') && !this.cb('lm16_2.atca_ags'); k[w1('ags')] = !this.agsOn; k[w1('lgc')] = !this.lgc; k[w1('iss')] = !this.imu; k[w1('rcs_tca')] = [1, 2, 3, 4].some(i => q('a', i) && !this.cb(TCA.a[i - 1]) || q('b', i) && !this.cb(TCA.b[i - 1])); k[w1('rcs_a_reg')] = !on.sovA; k[w1('rcs_b_reg')] = !on.sovB; k[w1('dc_bus')] = !this.ownC || !this.ownL; k[w1('cabin')] = this.cabin < 4.1; k[w1('suit_fan')] = !this.fan;
      k[w2('asc_qty')] = !full && S.fuelFrac < .04; k[w2('eng_gmbl')] = full && (sw['lm3.toggle.eng_gmbl'] !== 1 || !this.cb('lm11_1.deca_gmbl')); k[w2('inverter')] = !this.ac; k[w2('battery')] = full && on.desBats && !(on.l1h || on.l1l) && !on.l2 || full && !on.desBats; k[w2('rndz_rdr')] = false; k[w2('ed_relays')] = sw['lm8.toggle.master_arm'] === 1; k[w2('rcs')] = Math.min(this.rcsA, this.rcsB) < .1; k[w2('heater')] = [1, 2, 3, 4].some(i => sw['lm3.toggle.rcs_heater_quad_' + i] === 0); k[w2('ecs')] = !this.fan; k[w2('glycol')] = !this.pump || this.warm > .3; k[w2('s_bd_rcvr')] = sw['lm12.toggle.s_band_range'] === -1 && this.signal < .5;
    }
    k[w2('c_w_pwr')] = !cw && this.cdr;
    const news = Object.keys(k).some(n => k[n] && !this.seen[n] && !/ed_relays/.test(n)); for (const n in k) this.seen[n] = k[n]; if (this.quiet > 0) { this.quiet -= dt; } else if (news && this.cb('lm16_2.master_alarm')) this.alarm = true; if (this.alarm && !this.cb('lm16_2.master_alarm')) this.alarm = false; k['lm1.raise.master_alarm'] = k['lm2.raise.master_alarm'] = this.alarm;
    const con = S.probe && !this.stopped && full; k['lm1.lamp.lunar_contact'] = con && this.cdr; k['lm3.lamp.lunar_contact'] = con && this.lmp; k['lm2.lamp.glycol'] = !this.pump; k['lm2.lamp.suit_fan'] = !this.fan; k['lm3.lamp.no_track'] = this.v('lm3.knob.rendezvous_radar') !== 2;
    if (this.lgc) { const d = this.d, low = L.b.name === 'moon' && L.sea < 45000 && !S.landed && full; k[w4('no_att')] = !this.imu; k[w4('key_rel')] = !!(d.v || d.entry); k[w4('opr_err')] = d.err; k[w4('prog')] = !!d.code; k[w4('restart')] = !!d.restart; k[w4('alt')] = low && !this.radar; k[w4('vel')] = low && !this.radar; k[w4('tracker')] = false; k[w4('temp')] = this.warm > .8; if (d.test > 0) for (const n in this.info) if (n.startsWith('lm4.window.') && !/spare/.test(n)) k[n] = true; }
    const T = sw['lm3.knob.lamp_tone_test']; if (T > 1 && this.cdr) for (const n in this.info) { const c = this.info[n]; if (c.kind !== 'light' && !/master_alarm/.test(n)) continue; if (T === 2 && /^lm1\.window/.test(n) || T === 4 && /^lm2\.window/.test(n) || T === 5 && /^lm1\.window/.test(n) || T === 6 && /^lm2\.window/.test(n) || T === 3 && /contact/.test(n) || T === 7 && /lm4\.window|contact|no_track/.test(n)) k[n] = true; } this.lamp = k;
  }
  // talkback flags: true shows the striped side
  flags() {
    const on = this.on, sw = this.sw, f = { 'lm1.flag.ascent_he_reg_1': !on.ar1, 'lm1.flag.ascent_he_reg_2': !on.ar2, 'lm1.flag.descent_he_reg_1': !on.dr1, 'lm1.flag.descent_he_reg_2': !on.dr2, 'lm2.flag.sys_a_asc_fuel': !!on.fa1, 'lm2.flag.sys_a_asc_oxid': !!on.fa2, 'lm2.flag.sys_b_asc_fuel': !!on.fb1, 'lm2.flag.sys_b_asc_oxid': !!on.fb2, 'lm2.flag.crossfeed': !!on.cross, 'lm2.flag.main_sov_a': !on.sovA, 'lm2.flag.main_sov_b': !on.sovB, 'lm8.flag.des_fuel_vent': !on.dfv, 'lm8.flag.des_oxid_vent': !on.dov, 'lm8.flag.ldg_gear_deploy': false, 'lm12.flag.tape': sw['lm12.toggle.tape_recorder'] !== 1 };
    const full = this.S.stage === 'full' && on.desBats; Object.assign(f, { 'lm14.flag.lmp_bat_1': !(full && (on.l1h || on.l1l)), 'lm14.flag.lmp_bat_2': !(full && on.l2), 'lm14.flag.cdr_bat_3': !(full && on.c3), 'lm14.flag.cdr_bat_4': !(full && (on.c4h || on.c4l)), 'lm14.flag.lunar_bat': !(full && (on.lunL || on.lunC)), 'lm14.flag.des_bats': !full, 'lm14.flag.bat_5_normal_lmp_feed': !on.b5n, 'lm14.flag.bat_5_back_up_cdr_feed': !on.b5b, 'lm14.flag.bat_6_normal_cdr_feed': !on.b6n, 'lm14.flag.bat_6_back_up_lmp_feed': !on.b6b });
    for (const s of 'ab') for (const i of [1, 2, 3, 4]) f[`lm2.flag.sys_${s}_quad_${i}`] = sw[`lm2.toggle.lgc_thruster_sys_${s}_quad_${i}`] !== 1; return f;
  }
  // the volt and amp needles
  meters() {
    const on = this.on, full = this.S.stage === 'full' && on.desBats, i = this.sw['lm14.knob.power_temp_mon'], load = 12 + 9 * this.fan + 8 * !!this.pump + 14 * !!this.ac + 10 * !!this.lgc + 8 * !!this.agsOn + 5 * !!this.radar, B = [on.l1h || on.l1l, on.l2, on.c3, on.c4h || on.c4l, on.lunL || on.lunC], n = B.filter(Boolean).length || 1, sag = 30.5 - load * .02;
    if (i === 0) return [this.sw['lm14.toggle.ed_volts'] ? 37 : 20, 0]; if (i === 1) return [20, 0]; if (i <= 6) { const x = B[i - 2]; return full ? [x ? sag : 32.5, x ? load / n : 0] : [20, 0]; } if (i === 7 || i === 8) { const x = i === 7 ? on.b5n || on.b5b : on.b6n || on.b6b; return [x ? sag : 33, x ? load / (full ? n + 1 : 2) : 0]; } if (i === 9) return [this.cdr ? sag : 20, this.cdr ? load / 2 : 0]; if (i === 10) return [this.lmp ? sag : 20, this.lmp ? load / 2 : 0]; return [this.ac ? 38 : 20, 0];
  }
}
