/** Exercises done one side at a time, by the body part that changes sides. */
const ONE_SIDED: Record<'leg' | 'arm' | 'side', string> = {
  leg: 'compression_single one_leg_fl box_pistol assisted_pistol pistol_squat sl_glute_bridge split_squat shrimp_squat bulgarian_squat step_up sl_calf_raise sl_wall_sit x_dragon_squat sl_hop x_sl_rdl x_sl_rdl_3way x_half_split x_split x_split_blocks x_clamshell x_slr x_side_leg_raise stretch_hipflex',
  arm: 'one_arm_elbow_lever oael_assisted oael_straddle archer_pushup incline_oap one_arm_pushup oa_active_hang archer_pullup assisted_oap negative_oap one_arm_pullup oahs_assisted straddle_oahs oahs one_arm_fl',
  side: 'side_plank side_plank_dip star_plank x_bird_dog',
};

const partOfMove = (exId: string) => (Object.keys(ONE_SIDED) as (keyof typeof ONE_SIDED)[]).find(k => ONE_SIDED[k].split(' ').includes(exId));

/** " each leg", " each arm", " each side", or nothing for moves that use both at once. */
export function eachOf(exId: string): string {
  const part = partOfMove(exId);
  return part ? ` each ${part}` : '';
}
/** "Left leg, then right leg": the order to do one set of a one-sided move in. Empty for moves that use both at once. */
export function sidesOf(exId: string): string {
  const part = partOfMove(exId);
  return part ? `Left ${part}, then right ${part}` : '';
}

/** Moves counted in reps that people often add a weight to. The weight box is optional on these. */
export const canHoldWeight = (exId: string) => 'bw_squat split_squat bulgarian_squat cossack_squat step_up jump_squat sl_calf_raise x_calf_raise x_glute_bridge sl_glute_bridge x_sl_rdl pistol_squat shrimp_squat'.split(' ').includes(exId);
