import type { Exercise } from './types'

const list: Exercise[] = [
  // ---------- Warm-up and cool-down ----------
  {
    id: 'march', name: 'Fast walk or march in place', target: 'warm-up', muscles: ['quads', 'calves'], log: 'time',
    steps: ['Stand tall and lift one knee at a time.', 'Swing the opposite arm with each step.', 'Keep a brisk pace for 4 minutes.'],
    mistake: 'Leaning back. Keep your chest up and over your hips.',
  },
  {
    id: 'arm-circles', name: 'Arm circles', target: 'shoulders', muscles: ['sideDelt', 'frontDelt'], log: 'reps',
    steps: ['Lift both arms out to the sides.', 'Make small circles, then bigger ones.', 'Do 10 forwards, then 10 backwards.'],
    mistake: 'Shrugging. Keep your shoulders down and relaxed.',
  },
  {
    id: 'bw-squat', name: 'Bodyweight squat', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'reps',
    steps: ['Feet shoulder-width apart, arms forward.', 'Sit your hips back and down.', 'Push through the whole foot to stand.'],
    mistake: 'Knees falling inwards. Push them out over your toes.',
  },
  {
    id: 'hip-hinge', name: 'Hip hinge', target: 'hamstrings and glutes', muscles: ['hamstrings', 'glutes'], log: 'reps',
    steps: ['Stand tall with soft knees.', 'Push your hips back, keep your back flat.', 'Squeeze your glutes to stand up.'],
    mistake: 'Rounding the back. Hinge at the hips, not the spine.',
  },
  {
    id: 'slow-walk', name: 'Slow walk', target: 'cool-down', muscles: ['quads', 'calves'], log: 'time',
    steps: ['Walk at an easy pace.', 'Breathe slowly through your nose.', 'Let your heart rate come down.'],
    mistake: 'Stopping suddenly after hard sets. Keep moving gently.',
  },
  {
    id: 'quad-stretch', name: 'Thigh stretch', target: 'front of thighs', muscles: ['quads'], log: 'time',
    steps: ['Stand tall, hold a wall if needed.', 'Hold one ankle behind you.', 'Knees together, push the hip forward a little.'],
    mistake: 'Arching the lower back. Keep your ribs down.',
  },
  {
    id: 'hamstring-stretch', name: 'Hamstring stretch', target: 'back of thighs', muscles: ['hamstrings'], log: 'time',
    steps: ['Put one heel on a low step, leg straight.', 'Lean forward from the hips with a flat back.', 'Stop at a gentle stretch and breathe.'],
    mistake: 'Rounding your back to reach further.',
  },

  // ---------- Phase 1 ----------
  {
    id: 'dead-hang', name: 'Dead hang', target: 'grip and back', muscles: ['forearms', 'lats'], log: 'time',
    steps: ['Grip the bar a little wider than your shoulders.', 'Hang with straight arms. Feet can rest lightly on a box.', 'Breathe and keep your ribs down.'],
    mistake: 'Dropping off suddenly. Step down onto the box with control.',
  },
  {
    id: 'db-hold', name: 'Hold dumbbells and stand tall', target: 'grip and posture', muscles: ['forearms', 'upperBack'], log: 'time', timedWeight: true,
    steps: ['Pick up two dumbbells with a strong grip.', 'Stand tall, shoulders back and down.', 'Hold and breathe steadily.'],
    mistake: 'Letting the shoulders roll forward.',
  },
  {
    id: 'flat-db-press', name: 'Flat dumbbell press', target: 'chest', muscles: ['chest', 'triceps'], log: 'weight',
    steps: ['Lie on the bench, feet flat on the floor.', 'Lower the dumbbells slowly to chest level.', 'Press up until your arms are straight.'],
    mistake: 'Bouncing the dumbbells at the bottom. Lower with control.',
  },
  {
    id: 'floor-db-press', name: 'Floor dumbbell press', target: 'chest', muscles: ['chest', 'triceps'], log: 'weight',
    steps: ['Lie on the floor with knees bent.', 'Lower until your upper arms touch the floor.', 'Press up until your arms are straight.'],
    mistake: 'Letting the elbows slam into the floor.',
  },
  {
    id: 'one-arm-row', name: 'One-arm dumbbell row', target: 'back', muscles: ['lats', 'upperBack'], log: 'weight',
    steps: ['One knee and one hand on the bench, back flat.', 'Pull the dumbbell towards your hip.', 'Lower slowly until the arm is straight.'],
    mistake: 'Twisting the body to lift. Keep your chest facing the bench.',
  },
  {
    id: 'chest-supported-row', name: 'Chest-supported dumbbell row', target: 'back', muscles: ['lats', 'upperBack'], log: 'weight',
    steps: ['Lie face down on an incline bench.', 'Let the dumbbells hang, then pull elbows back.', 'Squeeze your shoulder blades, then lower.'],
    mistake: 'Lifting the chest off the pad.',
  },
  {
    id: 'lateral-raise', name: 'Lateral raise', target: 'side shoulders', muscles: ['sideDelt'], log: 'weight',
    steps: ['Stand tall, dumbbells at your sides.', 'Raise your arms out to the sides, elbows soft.', 'Stop at shoulder height, then lower slowly.'],
    mistake: 'Swinging the body to lift. Go lighter instead.',
  },
  {
    id: 'one-arm-lateral-raise', name: 'One-arm lateral raise', target: 'side shoulders', muscles: ['sideDelt'], log: 'weight',
    steps: ['Hold a support with your free hand.', 'Raise one arm out to the side.', 'Stop at shoulder height, lower slowly.'],
    mistake: 'Shrugging the shoulder up to your ear.',
  },
  {
    id: 'db-curl', name: 'Dumbbell biceps curl', target: 'biceps', muscles: ['biceps'], log: 'weight',
    steps: ['Stand tall, palms facing forward.', 'Curl up, keep elbows by your sides.', 'Lower slowly until the arms are straight.'],
    mistake: 'Swinging the elbows forward.',
  },
  {
    id: 'seated-curl', name: 'Seated curl', target: 'biceps', muscles: ['biceps'], log: 'weight',
    steps: ['Sit at the end of a bench, back tall.', 'Curl up, elbows stay still.', 'Lower slowly all the way.'],
    mistake: 'Leaning back to lift the weight.',
  },

  // Push-up path levels
  {
    id: 'pushup-wall', name: 'Wall push-up', target: 'chest and core', muscles: ['chest', 'triceps'], log: 'reps', pushupLevel: 0,
    steps: ['Hands on the wall at shoulder height.', 'Body in one straight line.', 'Bend elbows to bring your chest to the wall, push back.'],
    mistake: 'Letting the hips sag or stick out.',
  },
  {
    id: 'pushup-high', name: 'High incline push-up', target: 'chest and core', muscles: ['chest', 'triceps'], log: 'reps', pushupLevel: 1,
    steps: ['Hands on a high bench, body straight.', 'Lower your chest to the edge.', 'Push the bench away to come up.'],
    mistake: 'Elbows flaring straight out. Keep them at about 45 degrees.',
  },
  {
    id: 'pushup-low', name: 'Incline push-up (low bench)', target: 'chest and core', muscles: ['chest', 'triceps'], log: 'reps', pushupLevel: 2,
    steps: ['Hands on a low bench or step.', 'Squeeze glutes, body in a line.', 'Lower slowly, then push up.'],
    mistake: 'Head dropping first. Lead with the chest.',
  },
  {
    id: 'pushup-knee', name: 'Knee push-up', target: 'chest and core', muscles: ['chest', 'triceps'], log: 'reps', pushupLevel: 3,
    steps: ['Knees on the floor, hands under shoulders.', 'Straight line from knees to head.', 'Lower your chest, then push up.'],
    mistake: 'Bending at the hips. Keep the line straight.',
  },
  {
    id: 'pushup-floor', name: 'Push-up', target: 'chest and core', muscles: ['chest', 'triceps'], log: 'reps', pushupLevel: 4,
    steps: ['Hands under shoulders, on your toes.', 'Lower as one straight piece.', 'Push the floor away.'],
    mistake: 'Hips sagging. Tighten your stomach and glutes.',
  },

  // ---------- Phase 1 legs ----------
  {
    id: 'box-squat-bw', name: 'Bodyweight squat to a bench', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'reps',
    steps: ['Stand in front of a bench, feet shoulder-width.', 'Sit back until you lightly touch the bench.', 'Stand up without rocking.'],
    mistake: 'Dropping onto the bench. Touch it lightly.',
  },
  {
    id: 'sit-to-stand', name: 'Sit-to-stand', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'reps',
    steps: ['Sit on a bench, feet flat.', 'Lean forward a little and stand up.', 'Sit back down slowly.'],
    mistake: 'Using your hands to push off.',
  },
  {
    id: 'rdl', name: 'Romanian dumbbell deadlift', target: 'hamstrings and glutes', muscles: ['hamstrings', 'glutes'], log: 'weight',
    steps: ['Stand tall, dumbbells in front of thighs.', 'Push hips back, slide weights down your legs.', 'Stop at a stretch, then stand tall.'],
    mistake: 'Rounding the back to go lower.',
  },
  {
    id: 'glute-bridge', name: 'Glute bridge', target: 'glutes and hamstrings', muscles: ['glutes', 'hamstrings'], log: 'reps',
    steps: ['Lie on your back, knees bent, feet flat.', 'Push through heels to lift your hips.', 'Squeeze glutes at the top, lower slowly.'],
    mistake: 'Arching the lower back at the top.',
  },
  {
    id: 'lat-pulldown', name: 'Lat pulldown', target: 'wide back', muscles: ['lats', 'biceps'], log: 'weight',
    steps: ['Sit with thighs under the pad.', 'Pull the bar to your upper chest.', 'Let it rise slowly until arms are straight.'],
    mistake: 'Leaning far back and yanking the bar.',
  },
  {
    id: 'two-db-row', name: 'Two-dumbbell bent-over row', target: 'back', muscles: ['lats', 'upperBack'], log: 'weight',
    steps: ['Hinge forward with a flat back.', 'Pull both dumbbells towards your hips.', 'Lower slowly until arms are straight.'],
    mistake: 'Standing up as you pull.',
  },
  {
    id: 'calf-raise', name: 'Standing calf raise', target: 'calves', muscles: ['calves'], log: 'weight', bodyweightOk: true,
    steps: ['Stand tall, one hand on a wall.', 'Rise up high onto your toes.', 'Lower your heels slowly.'],
    mistake: 'Bouncing. Pause at the top.',
  },
  {
    id: 'seated-calf-raise', name: 'Seated calf raise', target: 'calves', muscles: ['calves'], log: 'reps',
    steps: ['Sit on a bench, feet flat.', 'Lift your heels as high as you can.', 'Lower slowly.'],
    mistake: 'Moving too fast to feel the calves.',
  },
  {
    id: 'seated-db-calf-raise', name: 'Seated dumbbell calf raise', target: 'calves', muscles: ['calves'], log: 'weight',
    steps: ['Sit with dumbbells resting on your knees.', 'Lift your heels high.', 'Lower slowly.'],
    mistake: 'Letting the dumbbells slide off the knees.',
  },
  {
    id: 'dead-bug', name: 'Dead bug', target: 'deep core', muscles: ['core'], log: 'reps',
    steps: ['Lie on your back, arms up, knees over hips.', 'Lower one arm and the opposite leg slowly.', 'Keep your lower back flat, then switch.'],
    mistake: 'Lower back lifting off the floor.',
  },
  {
    id: 'heel-taps', name: 'Heel taps', target: 'deep core', muscles: ['core'], log: 'reps',
    steps: ['Lie on your back, knees bent over hips.', 'Lower one heel to tap the floor.', 'Bring it back and switch legs.'],
    mistake: 'Holding your breath. Breathe out as you lower.',
  },
  {
    id: 'knee-plank', name: 'Knee plank', target: 'core', muscles: ['core'], log: 'time',
    steps: ['Forearms on the floor, knees down.', 'Straight line from knees to head.', 'Squeeze glutes and breathe.'],
    mistake: 'Hips pushed up high.',
  },
  {
    id: 'wall-plank', name: 'Wall plank', target: 'core', muscles: ['core'], log: 'time',
    steps: ['Forearms on a wall, feet back.', 'Body in one straight line.', 'Hold and breathe steadily.'],
    mistake: 'Standing too upright. Step your feet back a little.',
  },

  // ---------- Phase 2 ----------
  {
    id: 'incline-db-press', name: 'Incline dumbbell press', target: 'upper chest', muscles: ['upperChest', 'frontDelt'], log: 'weight',
    steps: ['Set the bench to a low incline.', 'Lower the dumbbells to upper chest.', 'Press up and slightly together.'],
    mistake: 'Setting the bench too steep. A low angle works the chest.',
  },
  {
    id: 'seated-shoulder-press', name: 'Seated dumbbell shoulder press', target: 'shoulders', muscles: ['frontDelt', 'sideDelt', 'triceps'], log: 'weight',
    steps: ['Sit tall, dumbbells at shoulder height.', 'Press straight up overhead.', 'Lower slowly to shoulder height.'],
    mistake: 'Arching the lower back. Keep your ribs down.',
  },
  {
    id: 'standing-shoulder-press', name: 'Standing dumbbell press', target: 'shoulders', muscles: ['frontDelt', 'sideDelt', 'triceps'], log: 'weight',
    steps: ['Stand tall, glutes tight.', 'Press the dumbbells overhead.', 'Lower slowly to shoulder height.'],
    mistake: 'Leaning back to push the weight up.',
  },
  {
    id: 'overhead-triceps', name: 'Overhead dumbbell triceps extension', target: 'triceps', muscles: ['triceps'], log: 'weight',
    steps: ['Hold one dumbbell overhead with both hands.', 'Lower it behind your head, elbows point up.', 'Straighten your arms to lift.'],
    mistake: 'Elbows flaring wide. Keep them close to your head.',
  },
  {
    id: 'lying-triceps', name: 'Lying dumbbell triceps extension', target: 'triceps', muscles: ['triceps'], log: 'weight',
    steps: ['Lie on a bench, arms straight up.', 'Bend only the elbows to lower beside your head.', 'Straighten your arms.'],
    mistake: 'Moving the upper arms. Only the elbows bend.',
  },
  {
    id: 'goblet-squat', name: 'Goblet squat', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'weight',
    steps: ['Hold one dumbbell at your chest.', 'Sit down between your knees, chest up.', 'Push through the whole foot to stand.'],
    mistake: 'Heels lifting. Keep your weight across the whole foot.',
  },
  {
    id: 'db-box-squat', name: 'Dumbbell box squat', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'weight',
    steps: ['Hold a dumbbell at your chest, bench behind you.', 'Sit back until you touch the bench.', 'Stand up tall.'],
    mistake: 'Relaxing fully on the bench. Just touch it.',
  },
  {
    id: 'weighted-glute-bridge', name: 'Weighted glute bridge', target: 'glutes and hamstrings', muscles: ['glutes', 'hamstrings'], log: 'weight',
    steps: ['Lie on your back, dumbbell on your hips.', 'Push through heels to lift the hips.', 'Squeeze at the top, lower slowly.'],
    mistake: 'Pushing through the toes. Use your heels.',
  },
  {
    id: 'reverse-lunge', name: 'Reverse lunge', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'weight', bodyweightOk: true,
    steps: ['Stand tall, step one foot back.', 'Lower until the back knee nearly touches.', 'Push through the front foot to stand.'],
    mistake: 'Front knee caving in. Keep it over the toes.',
  },
  {
    id: 'low-step-up', name: 'Low step-up', target: 'thighs and glutes', muscles: ['quads', 'glutes'], log: 'weight', bodyweightOk: true,
    steps: ['Put one whole foot on a low step.', 'Push through that foot to step up.', 'Step down slowly.'],
    mistake: 'Pushing off the back foot. Let the top leg do the work.',
  },
  {
    id: 'plank', name: 'Plank', target: 'core', muscles: ['core'], log: 'time',
    steps: ['Forearms on the floor, on your toes.', 'Straight line from heels to head.', 'Squeeze glutes and breathe.'],
    mistake: 'Hips sagging towards the floor.',
  },
  {
    id: 'wrist-curl', name: 'Wrist curl', target: 'forearms', muscles: ['forearms'], log: 'weight',
    steps: ['Sit, forearms on thighs, palms up.', 'Let the wrists bend down.', 'Curl the dumbbells up with the wrists only.'],
    mistake: 'Lifting the forearms off the thighs.',
  },
  {
    id: 'reverse-wrist-curl', name: 'Reverse wrist curl', target: 'forearms', muscles: ['forearms'], log: 'weight',
    steps: ['Sit, forearms on thighs, palms down.', 'Lower the backs of your hands.', 'Lift the hands up with the wrists only.'],
    mistake: 'Going too heavy. Use a light weight.',
  },
  {
    id: 'towel-squeeze', name: 'Towel squeeze', target: 'forearms', muscles: ['forearms'], log: 'reps',
    steps: ['Roll a towel and hold it in both hands.', 'Squeeze as hard as you can for 2 seconds.', 'Relax and repeat.'],
    mistake: 'Holding your breath while squeezing.',
  },
  {
    id: 'towel-twist', name: 'Towel twist', target: 'forearms', muscles: ['forearms'], log: 'reps',
    steps: ['Hold a rolled towel with both hands.', 'Twist like wringing out water.', 'Switch direction each time.'],
    mistake: 'Moving the shoulders. Twist from the wrists.',
  },
  {
    id: 'db-pullover', name: 'Dumbbell pullover', target: 'lats and chest', muscles: ['lats', 'chest'], log: 'weight',
    steps: ['Lie on a bench, one dumbbell above your chest.', 'Lower it behind your head, elbows soft.', 'Pull it back over your chest.'],
    mistake: 'Bending the elbows a lot. Keep them almost straight.',
  },
  {
    id: 'floor-pullover', name: 'Floor pullover', target: 'lats and chest', muscles: ['lats', 'chest'], log: 'weight',
    steps: ['Lie on the floor, knees bent.', 'Lower the dumbbell behind your head to the floor.', 'Pull it back over your chest.'],
    mistake: 'Arching your back as the weight goes back.',
  },
  {
    id: 'rear-raise', name: 'Bent-over rear raise', target: 'rear shoulders and posture', muscles: ['rearDelt', 'upperBack'], log: 'weight',
    steps: ['Hinge forward with a flat back.', 'Raise the dumbbells out to the sides.', 'Squeeze shoulder blades, lower slowly.'],
    mistake: 'Using heavy weights and swinging. Go light.',
  },
  {
    id: 'incline-rear-raise', name: 'Lying rear raise on incline bench', target: 'rear shoulders and posture', muscles: ['rearDelt', 'upperBack'], log: 'weight',
    steps: ['Lie face down on an incline bench.', 'Raise the dumbbells out to the sides.', 'Pause, then lower slowly.'],
    mistake: 'Shrugging up to your ears.',
  },
  {
    id: 'hammer-curl', name: 'Hammer curl', target: 'biceps and forearms', muscles: ['biceps', 'forearms'], log: 'weight',
    steps: ['Palms face each other.', 'Curl up, elbows by your sides.', 'Lower slowly.'],
    mistake: 'Rocking the body.',
  },
  {
    id: 'cross-hammer-curl', name: 'Cross-body hammer curl', target: 'biceps and forearms', muscles: ['biceps', 'forearms'], log: 'weight',
    steps: ['Palms face your body.', 'Curl one dumbbell across towards the other shoulder.', 'Lower slowly and switch arms.'],
    mistake: 'Twisting the upper body.',
  },
  {
    id: 'bw-squat-slow', name: 'Bodyweight squat with 3-sec lowering', target: 'legs', muscles: ['quads', 'glutes'], log: 'reps',
    steps: ['Feet shoulder-width, arms forward.', 'Count 3 seconds on the way down.', 'Stand up strong.'],
    mistake: 'Rushing the lowering part.',
  },
  {
    id: 'incline-curl', name: 'Incline dumbbell curl', target: 'biceps', muscles: ['biceps'], log: 'weight',
    steps: ['Sit back on an incline bench, arms hanging.', 'Curl up without moving the elbows.', 'Lower all the way down.'],
    mistake: 'Elbows swinging forward.',
  },
  {
    id: 'farmers-walk', name: "Farmer's walk", target: 'grip, core and posture', muscles: ['forearms', 'core', 'upperBack'], log: 'time', timedWeight: true,
    steps: ['Pick up two dumbbells, stand tall.', 'Walk with short, steady steps.', 'Shoulders back, eyes forward.'],
    mistake: 'Leaning to one side.',
  },
  {
    id: 'farmers-hold', name: "Farmer's hold", target: 'grip, core and posture', muscles: ['forearms', 'core', 'upperBack'], log: 'time', timedWeight: true, anim: 'db-hold',
    steps: ['Hold two dumbbells at your sides.', 'Stand tall, shoulders down.', 'Breathe and hold.'],
    mistake: 'Shrugging the shoulders up.',
  },
  {
    id: 'reverse-crunch', name: 'Reverse crunch', target: 'abdomen', muscles: ['core'], log: 'reps',
    steps: ['Lie on your back, knees bent up.', 'Curl your hips off the floor towards your chest.', 'Lower slowly.'],
    mistake: 'Swinging the legs. Use your stomach.',
  },

  // ---------- Pull-up path ----------
  {
    id: 'scap-pull', name: 'Shoulder-blade pulls', target: 'back and shoulders', muscles: ['lats', 'upperBack'], log: 'reps',
    steps: ['Hang from the bar with straight arms.', 'Pull your shoulders down, away from your ears.', 'Relax back up slowly. Arms stay straight.'],
    mistake: 'Bending the elbows. This is a small shoulder movement.',
  },
  {
    id: 'foot-pullup', name: 'Foot-assisted pull-up', target: 'back and biceps', muscles: ['lats', 'biceps'], log: 'reps-help',
    steps: ['Feet on a stable box, hands on the bar.', 'Pull your chest up, legs help only as needed.', 'Lower slowly to straight arms.'],
    mistake: 'Jumping up with the legs. Let the arms work.',
  },
  {
    id: 'slow-lowering', name: 'Slow lowering', target: 'back and biceps', muscles: ['lats', 'biceps'], log: 'reps-lower',
    steps: ['Step up so your chin is over the bar.', 'Lower yourself for 3-5 seconds.', 'Step up again. Do not jump.'],
    mistake: 'Dropping fast at the end. Control it all the way.',
  },
  {
    id: 'top-hold', name: 'Top hold', target: 'back and biceps', muscles: ['lats', 'biceps'], log: 'time',
    steps: ['Step up so your chin is over the bar.', 'Hold, elbows pulled down.', 'Step down when the time is done.'],
    mistake: 'Letting the chin drop below the bar.',
  },
  {
    id: 'light-help-pullup', name: 'Pull-up with very little help', target: 'back and biceps', muscles: ['lats', 'biceps'], log: 'reps-help',
    steps: ['One toe rests lightly on the box.', 'Pull up mostly with your arms.', 'Lower slowly.'],
    mistake: 'Pushing hard with the foot.',
  },
  {
    id: 'pullup-attempt', name: 'Pull-up attempt', target: 'back and biceps', muscles: ['lats', 'biceps'], log: 'attempt',
    steps: ['Start from straight arms, no swing.', 'Pull your elbows towards your pockets.', 'Chin over the bar, then lower slowly.'],
    mistake: 'Kicking or swinging to get up.',
  },
  {
    id: 'slow-lat-pulldown', name: 'Slow lat pulldown (3-sec lowering)', target: 'wide back', muscles: ['lats', 'biceps'], log: 'weight', anim: 'lat-pulldown-slow',
    steps: ['Thighs under the pad.', 'Pull the bar to your upper chest.', 'Count 3 seconds as it goes back up.'],
    mistake: 'Letting the weight pull your arms up fast.',
  },

  // ---------- Posture ----------
  {
    id: 'chin-tuck', name: 'Chin tuck', target: 'neck posture', muscles: ['neck'], log: 'reps',
    steps: ['Sit or stand tall.', 'Slide your chin straight back.', 'Hold 2 seconds and relax.'],
    mistake: 'Tilting the head down instead of sliding it back.',
  },
  {
    id: 'doorway-stretch', name: 'Doorway chest stretch', target: 'chest', muscles: ['chest'], log: 'time',
    steps: ['Forearm on the door frame, elbow at shoulder height.', 'Step forward gently.', 'Feel the stretch across the chest and breathe.'],
    mistake: 'Pushing into pain. A gentle stretch is enough.',
  },
  {
    id: 'wall-slide', name: 'Wall slide', target: 'upper back and shoulders', muscles: ['upperBack', 'rearDelt'], log: 'reps',
    steps: ['Back and arms against a wall.', 'Slide the arms up slowly.', 'Slide down, squeezing shoulder blades.'],
    mistake: 'Arching the back off the wall.',
  },
  {
    id: 'cat-cow', name: 'Cat-cow', target: 'spine', muscles: ['upperBack', 'core'], log: 'reps',
    steps: ['Hands under shoulders, knees under hips.', 'Round your back up and look down.', 'Then lift your chest and look up.'],
    mistake: 'Moving too fast. Go slowly with your breath.',
  },
  {
    id: 'open-book', name: 'Open book', target: 'upper back and chest', muscles: ['upperBack', 'chest'], log: 'reps',
    steps: ['Lie on your side, knees bent, arms forward.', 'Open the top arm over to the other side.', 'Follow your hand with your eyes, then return.'],
    mistake: 'Letting the knees lift off the floor.',
  },
  {
    id: 'y-raise', name: 'Lying Y raise', target: 'upper back', muscles: ['upperBack', 'rearDelt'], log: 'reps',
    steps: ['Lie face down, arms in a Y shape.', 'Lift your arms a little off the floor.', 'Pause, then lower slowly.'],
    mistake: 'Lifting the head high. Keep the neck long.',
  },
]

export const EXERCISES: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]))

export const EXERCISE_LIST = list

/** Push-up path levels from easiest to hardest. */
export const PUSHUP_LEVELS = ['pushup-wall', 'pushup-high', 'pushup-low', 'pushup-knee', 'pushup-floor'] as const
export const PUSHUP_LEVEL_NAMES = ['Wall', 'High bench', 'Low bench', 'Knees', 'Floor']

export function getExercise(id: string): Exercise {
  const ex = EXERCISES[id]
  if (!ex) throw new Error(`Unknown exercise: ${id}`)
  return ex
}

export function animIdOf(id: string): string {
  return EXERCISES[id]?.anim ?? id
}
