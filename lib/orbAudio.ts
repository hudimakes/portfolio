const MUSIC_VOLUME = 0.52;
const MUSIC_URL = "/audio/night-orbit-loop.wav";
const ORB_SOUND_ATTENUATION = 10 ** (-3 / 20);
const HUM_ATTENUATION = ORB_SOUND_ATTENUATION ** 2;
const CONFIRM_ATTENUATION = ORB_SOUND_ATTENUATION;
const MOVEMENT_RELEASE_SECONDS = 0.28;
const ORB_SOUND_BOOST = 10 ** (2 / 20);
const MOVEMENT_EXTRA_BOOST = 10 ** (1 / 20);

export function createOrbAudio() {
  const context = new AudioContext();
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -6;
  compressor.knee.value = 4;
  compressor.ratio.value = 12;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.12;
  compressor.connect(context.destination);

  const output = context.createGain();
  output.gain.value = 0;
  output.connect(compressor);
  output.gain.setTargetAtTime(8, context.currentTime, 0.12);

  const musicLevel = context.createGain();
  musicLevel.gain.value = MUSIC_VOLUME;
  musicLevel.connect(compressor);
  const musicLoad = new AbortController();

  async function startMusic() {
    const { signal } = musicLoad;
    try {
      const response = await fetch(MUSIC_URL, { signal });
      if (!response.ok) throw new Error(`Music request returned ${response.status}`);

      const data = await response.arrayBuffer();
      if (signal.aborted) return;
      const buffer = await context.decodeAudioData(data);
      if (signal.aborted) return;

      const track = context.createBufferSource();
      track.buffer = buffer;
      track.loop = true;

      const fadeIn = context.createGain();
      fadeIn.gain.value = 0;
      fadeIn.gain.setTargetAtTime(1, context.currentTime, 0.45);
      track.connect(fadeIn).connect(musicLevel);
      track.start();
    } catch (error) {
      if (!signal.aborted) console.warn("Could not start the portfolio music.", error);
    }
  }

  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }

  const air = context.createBufferSource();
  air.buffer = noise;
  air.loop = true;

  const airFilter = context.createBiquadFilter();
  airFilter.type = "lowpass";
  airFilter.frequency.value = 380;
  airFilter.Q.value = 0.5;

  const airLevel = context.createGain();
  airLevel.gain.value = 0.05 * ORB_SOUND_ATTENUATION;
  air.connect(airFilter).connect(airLevel).connect(output);
  air.start();

  const hum = context.createOscillator();
  hum.type = "sawtooth";
  hum.frequency.value = 48;

  const humOvertone = context.createOscillator();
  humOvertone.type = "triangle";
  humOvertone.frequency.value = 96;
  humOvertone.detune.value = 8;

  const overtoneLevel = context.createGain();
  overtoneLevel.gain.value = 0.36;
  humOvertone.connect(overtoneLevel);

  const humFilter = context.createBiquadFilter();
  humFilter.type = "lowpass";
  humFilter.frequency.value = 180;
  humFilter.Q.value = 0.55;

  const humLevel = context.createGain();
  humLevel.gain.value = 0.023 * HUM_ATTENUATION * ORB_SOUND_BOOST;
  hum.connect(humFilter);
  overtoneLevel.connect(humFilter);
  humFilter.connect(humLevel).connect(output);

  const movementFilter = context.createBiquadFilter();
  movementFilter.type = "bandpass";
  movementFilter.frequency.value = 145;
  movementFilter.Q.value = 0.9;

  const movementLowPass = context.createBiquadFilter();
  movementLowPass.type = "lowpass";
  movementLowPass.frequency.value = 640;
  movementLowPass.Q.value = 0.707;

  const movementLevel = context.createGain();
  movementLevel.gain.value = 0;
  hum.connect(movementFilter);
  overtoneLevel.connect(movementFilter);
  air.connect(movementFilter);
  movementFilter.connect(movementLowPass).connect(movementLevel).connect(output);
  hum.start();
  humOvertone.start();

  function playChime(
    notes: [frequency: number, peak: number][],
    musicVolumeDuringCue: number,
    duration = 0.22,
  ) {
    if (context.state !== "running") return;

    const start = context.currentTime;
    musicLevel.gain.cancelScheduledValues(start);
    musicLevel.gain.setTargetAtTime(musicVolumeDuringCue, start, 0.025);
    musicLevel.gain.setTargetAtTime(MUSIC_VOLUME, start + duration + 0.055, 0.16);

    notes.forEach(([frequency, peak], index) => {
      const time = start + index * 0.055;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(peak, time + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      envelope.connect(output);

      const note = context.createOscillator();
      note.frequency.value = frequency;
      note.connect(envelope);
      note.onended = () => envelope.disconnect();
      note.start(time);
      note.stop(time + duration);
    });
  }

  let lastMovement = 0;

  return {
    context,
    startMusic,
    close() {
      musicLoad.abort();
      return context.close();
    },
    setRotationSpeed(radiansPerSecond: number) {
      if (context.state !== "running") return;

      const speed = Math.min(1, Math.max(0, (radiansPerSecond - 0.04) / 4));
      const movement = Math.round(Math.sqrt(speed) * 32) / 32;
      if (movement === lastMovement) return;

      const glide =
        movement === 0
          ? MOVEMENT_RELEASE_SECONDS
          : movement > lastMovement
            ? 0.035
            : 0.11;
      lastMovement = movement;
      const time = context.currentTime;
      hum.detune.setTargetAtTime(80 * movement, time, glide);
      humOvertone.detune.setTargetAtTime(8 + 100 * movement, time, glide);
      movementFilter.frequency.setTargetAtTime(145 + 260 * movement, time, glide);
      movementLevel.gain.setTargetAtTime(
        0.085 * ORB_SOUND_ATTENUATION * ORB_SOUND_BOOST * MOVEMENT_EXTRA_BOOST * movement,
        time,
        glide
      );
    },
    playHover() {
      playChime([[261.63, 0.03], [392, 0.024]], 0.43);
    },
    playConfirm() {
      playChime(
        [
          [523.25, 0.045 * CONFIRM_ATTENUATION],
          [783.99, 0.035 * CONFIRM_ATTENUATION],
        ],
        0.29
      );
    },
    playClose() {
      playChime([[293.66, 0.018], [196, 0.012]], 0.39, 0.16);
    },
  };
}
