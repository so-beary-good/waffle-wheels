// Arcade car physics on the XZ plane plus vertical motion for jumps.
// Pure functions, no rendering deps. Heading 0 faces +Z.

export const CAR = {
  maxSpeed: 55, // m/s (~198 km/h)
  maxReverse: 12,
  accel: 14, // m/s^2
  brake: 30,
  drag: 0.35, // fractional speed loss per second
  rollResist: 2.5, // m/s^2 when coasting
  offroadDecel: 18,
  offroadMaxSpeed: 18,
  steerRate: 2.2, // rad/s at full lock
  steerSpeed: 4, // steering angle per second when turning in
  steerReturn: 6, // self-centering rate when keys are released
  handbrakeDecel: 22,
  handbrakeSteer: 1.6,
  gravity: 20,
  boostTime: 5,
  boostSpeed: 1.3,
  boostAccel: 1.5,
  malusTime: 5,
  malusSpeed: 0.6,
};

export function createCar(x, z, heading) {
  return {
    x,
    z,
    y: 0,
    heading,
    speed: 0,
    steer: 0,
    vy: 0,
    onGround: true,
    onRamp: false,
    rampSlope: 0,
    boostTime: 0,
    malusTime: 0,
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function approach(value, target, rate, dt) {
  if (value < target) return Math.min(value + rate * dt, target);
  return Math.max(value - rate * dt, target);
}

export function boost(car) {
  car.boostTime = CAR.boostTime;
  car.malusTime = 0;
}

export function malus(car) {
  car.malusTime = CAR.malusTime;
  car.boostTime = 0;
}

// input: { throttle, brake, steer (-1..1), handbrake (bool) }
// env: { onRoad: bool, ramp: { y, slope } | null }
export function stepCar(car, input, dt, env = { onRoad: true }) {
  car.boostTime = Math.max(0, car.boostTime - dt);
  car.malusTime = Math.max(0, car.malusTime - dt);
  const boosting = car.boostTime > 0;
  const malused = car.malusTime > 0;
  const maxSpeed =
    CAR.maxSpeed *
    (boosting ? CAR.boostSpeed : 1) *
    (malused ? CAR.malusSpeed : 1);
  const accel = CAR.accel * (boosting ? CAR.boostAccel : 1);

  // Steering eases toward the input and self-centers on release.
  const rate = input.steer !== 0 ? CAR.steerSpeed : CAR.steerReturn;
  car.steer = approach(car.steer, input.steer, rate, dt);

  let speed = car.speed;
  if (car.onGround) {
    if (input.throttle > 0) speed += accel * input.throttle * dt;
    if (input.brake > 0) {
      if (speed > 0.5) speed -= CAR.brake * input.brake * dt;
      else speed -= accel * 0.6 * input.brake * dt; // reverse
    }
    if (input.throttle === 0 && input.brake === 0) {
      speed = approach(speed, 0, CAR.rollResist, dt);
    }
    if (input.handbrake) speed = approach(speed, 0, CAR.handbrakeDecel, dt);
    speed *= Math.max(0, 1 - CAR.drag * dt);
    if (!env.onRoad && speed > CAR.offroadMaxSpeed) {
      speed = approach(speed, CAR.offroadMaxSpeed, CAR.offroadDecel, dt);
    }
  } else {
    speed *= Math.max(0, 1 - 0.05 * dt); // air drag only
  }
  speed = clamp(speed, -CAR.maxReverse, maxSpeed);

  const speedFactor = clamp(Math.abs(speed) / 8, 0, 1);
  const highSpeedFactor = 1 / (1 + Math.abs(speed) / 60);
  const direction = speed >= 0 ? 1 : -1;
  const grip = input.handbrake ? CAR.handbrakeSteer : 1;
  const airFactor = car.onGround ? 1 : 0.3;
  car.heading +=
    car.steer *
    CAR.steerRate *
    speedFactor *
    highSpeedFactor *
    direction *
    grip *
    airFactor *
    dt;
  car.heading = Math.atan2(Math.sin(car.heading), Math.cos(car.heading));

  // Ramps: follow the surface, launch off the end.
  if (car.onGround) {
    if (env.ramp) {
      car.y = env.ramp.y;
      car.onRamp = true;
      car.rampSlope = env.ramp.slope;
    } else {
      if (car.onRamp && car.rampSlope > 0 && speed > 5) {
        car.onGround = false;
        car.vy = speed * car.rampSlope;
        car.y = Math.max(car.y, 0.05);
      }
      car.onRamp = false;
    }
  }
  if (!car.onGround) {
    car.vy -= CAR.gravity * dt;
    car.y += car.vy * dt;
    if (car.y <= 0) {
      car.y = 0;
      car.vy = 0;
      car.onGround = true;
    }
  }

  car.speed = speed;
  car.x += Math.sin(car.heading) * speed * dt;
  car.z += Math.cos(car.heading) * speed * dt;
  return car;
}
