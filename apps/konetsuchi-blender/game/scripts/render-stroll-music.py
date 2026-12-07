"""Render owned stroll score from ../src/stroll-music.js. Requires numpy and ffmpeg."""
import json
from pathlib import Path
import subprocess
import numpy as np

app = Path(__file__).resolve().parent.parent
score = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", """
import {STROLL_STEPS, stepDuration, stepNotes} from "./src/stroll-music.js";
const scores=Object.fromEntries(['day','night'].map(t=>[t,{
    step:stepDuration(t), notes:Array.from({length:STROLL_STEPS},(_,i)=>stepNotes(i,t))
}]));
console.log(JSON.stringify(scores));
"""], cwd=app))
rate = 44100
for tone, tune in score.items():
    gap = tune["step"]
    n = round(gap * len(tune["notes"]) * rate)
    signal = np.zeros((n, 2), np.float32)
    night = tone == "night"
    for step, notes in enumerate(tune["notes"]):
        for note in notes:
            hz = 440 * 2 ** ((note["midi"] - 69) / 12)
            duration = gap * note["beats"]
            voice = note["voice"]
            if voice == "bell":
                harmonics = [(1,1,1), (2.001,.19,.44), (3.004,.05,.18), (4.98,.022,.09)]
                pan, attack = .13, .015
            elif voice == "bass":
                harmonics = [(1,1,.83), (2,.16,.48), (3,.035,.26)]
                pan, attack = -.08, .055
            else:
                harmonics = [(1,1,.75), (2,.095,.5), (3,.048,.34), (4.99,.028,.12)]
                pan, attack = -.23, .025
            t = np.arange(round((duration+.26)*rate)) / rate
            x = np.zeros_like(t)
            attack_env = np.minimum(t/attack,1)**1.6
            ending = np.maximum(0, 1-(np.maximum(t-duration*.83, 0)/(duration*.17+.26)))**1.8
            for h, a, length in harmonics:
                x += np.sin(2*np.pi*hz*h*t)*a*np.exp(-t/(.12+duration*length*.56))
            x *= attack_env * ending * note["vol"]
            first = round(step*gap*rate)
            for channel in range(2):
                g = (1+pan*(1 if channel else -1))**.5
                np.add.at(signal[:,channel], (first+np.arange(len(x)))%n, g*x)
    wet=(.17 if night else .13)
    mono = signal.mean(axis=1)
    for channel in range(2):
        for i,mix in [(1,wet),(2,wet*.53),(3,wet*.29)]:
            signal[:,channel] += np.roll(mono, round((i*.095+channel*.024)*rate))*mix
    # Two stages: steady, clearly audible master level; soft peaks and headroom.
    rms = float(np.sqrt(np.mean(np.square(signal))))
    signal = np.tanh(signal * (.17/rms))
    result = (signal*32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","s16le","-ar",str(rate),
        "-ac","2","-i","pipe:0","-c:a","libmp3lame","-b:a","96k",str(app/"public"/"audio"/f"stroll-{tone}.mp3")],
        input=result, check=True)
