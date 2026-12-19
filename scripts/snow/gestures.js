/*! Nira Fusion 20261218 · gestures.ts + extras.json
MIT License

Copyright (c) 2026 Jakub Antalik

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const GestureLayer=(()=>{
const GESTURES= ['nod', 'shake', 'peek', 'happy', 'comfort', 'touch','sneeze','groove','wink','float'];


const score= {
    sneeze: {"pitch":[[0,0],[0.46,-0.23],[0.63,-0.16],[0.77,0.42],[0.93,-0.13],[1.2,0.06],[1.52,0]],"squash":[[0,0],[0.46,-0.09],[0.64,-0.055],[0.78,0.265],[0.99,-0.08],[1.2,0.04],[1.46,0]],"lid":[[0,0],[0.39,0.48],[0.55,0.1],[0.73,1],[0.93,1],[1.22,0]],"roll":[[0,0],[0.54,0.07],[0.8,-0.14],[1.14,0.035],[1.45,0]],"y":[[0,0],[0.5,-1.7],[0.82,3.8],[1,-1.3],[1.4,0]]},
    groove: {"roll":[[0,0],[0.3,-0.23],[0.7,0.23],[1.1,-0.26],[1.5,0.26],[1.88,-0.12],[2.28,0]],"squash":[[0,0],[0.14,0.15],[0.34,-0.06],[0.54,0.14],[0.74,-0.07],[0.94,0.17],[1.14,-0.08],[1.34,0.17],[1.54,-0.08],[1.74,0.2],[1.97,-0.05],[2.32,0]],"lookX":[[0,0],[0.22,-1],[0.62,1],[1.02,-1],[1.42,1],[1.9,0]],"y":[[0,0],[1.74,0],[1.96,-8],[2.19,1],[2.32,0]]},
    wink: {"roll":[[0,0],[0.38,0.16],[0.99,0.16],[1.45,-0.05],[1.7,0]],"squash":[[0,0],[0.2,0.12],[0.4,-0.045],[0.82,0],[1.23,0.06],[1.57,0]],"lookY":[[0,0],[0.3,-0.8],[1,-0.8],[1.35,0]],"yaw":[[0,0],[0.4,-0.16],[1,-0.16],[1.7,0]]},
    float: {"y":[[0,0],[0.24,2],[0.75,-15],[1.1,-12],[1.57,-16],[2.04,-12],[2.46,2],[2.8,0]],"squash":[[0,0],[0.23,0.22],[0.45,-0.09],[0.8,0.025],[1.24,0],[1.65,0.06],[2.23,-0.035],[2.46,0.23],[2.65,-0.07],[2.87,0.02],[3.1,0]],"roll":[[0,0],[0.85,-0.15],[1.66,0.18],[2.38,0]],"lookY":[[0,0],[0.35,-1],[1,-1],[1.48,1],[2.38,1],[2.62,0]]},
    nod: { pitch: [[0,0],[.20,.30],[.44,-.10],[.65,.12],[.94,0]], squash:[[0,0],[.20,.05],[.44,-.03],[.94,0]] },
    shake: { yaw:[[0,0],[.18,-.38],[.40,.38],[.62,-.28],[.84,.18],[1.12,0]], roll:[[0,0],[.18,.04],[.40,-.04],[.84,.02],[1.12,0]] },
    peek: {
        yaw:[[0,0],[.42,-.46],[.82,-.46],[1.12,0],[1.50,.46],[1.90,.46],[2.40,0]],
        pitch:[[0,0],[.42,-.18],[1.90,-.18],[2.40,0]],
        roll:[[0,0],[.42,-.23],[.82,-.23],[1.12,0],[1.50,.23],[1.90,.23],[2.40,0]],
        lookX:[[0,0],[.24,-1.4],[.82,-1.4],[1.08,0],[1.32,1.4],[1.90,1.4],[2.40,0]],
        y:[[0,0],[.42,-5],[1.90,-5],[2.40,0]]
    },
    happy: {
        y:[[0,0],[.18,3],[.32,0],[.66,-19],[.90,-15],[1.16,0],[1.24,2],[1.65,0]],
        squash:[[0,0],[.18,.18],[.43,-.10],[.95,-.04],[1.18,.22],[1.37,-.07],[1.53,.025],[1.75,0]],
        smile:[[0,0],[.24,1],[2.75,1],[3.20,0]]
    },
    comfort: { pitch:[[0,0],[.50,.10],[1.25,.10],[1.95,0]], roll:[[0,0],[.50,.14],[1.25,.14],[1.95,0]], lid:[[0,0],[.50,.24],[1.25,.24],[1.95,0]], squash:[[0,0],[.50,.035],[1.25,.035],[1.95,0]] },
    touch: { squash:[[0,0],[.12,.22],[.30,-.09],[.47,.045],[.70,0]], pitch:[[0,0],[.12,.10],[.32,-.05],[.70,0]], lid:[[0,0],[.10,.35],[.30,0]], y:[[0,0],[.12,2],[.32,-3],[.70,0]] }
};
const smooth = (a,b,t) => {
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u);
};
const turnProgress = (t) => {
    const u=Math.min(1,Math.max(0,(t-.42)/.68));return u*u*u*(10-15*u+6*u*u);
};
const channels= ['yaw','pitch','roll','y','squash','lookX','lookY','lid','smile'];
function sample(track, t) {
    if (!track || t >= track[track.length-1][0]) return 0;
    for (let i=1; i<track.length; i++) {
        const [end,b]=track[i], [start,a]=track[i-1];
        if (t<=end) { const u=Math.max(0,(t-start)/(end-start));return a+(b-a)*u*u*(3-2*u); }
    }
    return 0;
}
/** Additive damped motion. An interruption retains both displacement and velocity. */
class GestureLayer {
            kind= 'nod';
            age = 10;
            seen = new Set        ();
            clock = 0;
            happyAt = -10;
            pending;
            yawAnchor;
            previousYaw = 0;
            returning = false;
            values = Object.fromEntries(channels.map(k=>[k,0]));
            velocities = {...this.values};
    trigger(kind, id, enabled) {
        if (!id || !GESTURES.includes(kind) || this.seen.has(id)) return false;
        this.seen.add(id);
        if (this.seen.size>128) this.seen.delete(this.seen.values().next().value );
        if (!enabled) return false; // Consume suppressed events so resume cannot replay stale touches.
        // Finish a full airborne turn before another gesture changes the body.
        if (this.kind==='happy' && this.age<1.95) this.pending=kind;
        else this.start(kind);
        return true;
    }
            start(kind) {
        this.kind=kind;this.age=0;this.yawAnchor=undefined;
        if (kind==='happy') this.happyAt=this.clock;
        if (kind==='comfort'||kind==='shake') this.happyAt=-10;
    }
    reset() { this.age=10;this.happyAt=-10;this.pending=undefined;this.yawAnchor=undefined;for (const k of channels) this.values[k]=this.velocities[k]=0; }
    advance(dt) {
        let remaining=Math.min(.05,Math.max(0,dt));
        while (remaining>0) {
            const h=Math.min(1/120,remaining);remaining-=h;this.age+=h;this.clock+=h;
            if (this.pending && this.age>=1.95) { const next=this.pending;this.pending=undefined;this.start(next); }
            for (const k of channels) {
                let target=sample(score[this.kind][k],this.age);
                if (k==='smile') target=Math.max(target,sample(score.happy.smile,this.clock-this.happyAt));
                const w=k==='lookX'||k==='lookY'?30:24, damping=k==='squash'?.55:.72;
                this.velocities[k]+=(w*w*(target-this.values[k])-2*damping*w*this.velocities[k])*h;
                this.values[k]+=this.velocities[k]*h;
            }
        }
    }
    apply(base)       {
        const v=this.values;
        // Working already owns a hop/squash arc. Blend the extra bounce into the room it leaves.
        const takeover=this.kind==='happy' ? smooth(0,.22,this.age)*(1-smooth(1.65,1.95,this.age)) : 0;
        const bounceRoom=takeover+(1-takeover)*(1-base.w[1]), squish=v.squash*bounceRoom;
        // Exactly one monotone revolution in the air; 2π and 0 are the same landed orientation.
        const progress=this.kind==='happy' ? turnProgress(this.age) : 0;
        const spin=progress<1 ? 2*Math.PI*progress : 0;
        let yaw=base.yaw;
        if (takeover>0) {
            const returning=this.age>=1.65;
            if (this.yawAnchor===undefined || returning!==this.returning) {
                this.yawAnchor=Math.atan2(Math.sin(base.yaw),Math.cos(base.yaw));
                this.returning=returning;
            } else this.yawAnchor+=Math.atan2(Math.sin(base.yaw-this.previousYaw),Math.cos(base.yaw-this.previousYaw));
            this.previousYaw=base.yaw;
            yaw=this.yawAnchor*(1-takeover);
        }
        // Root x is intentionally untouched: expressive head turns never become horizontal walking.
        const smile=Math.min(1,Math.max(0,v.smile));
        const weight=Math.max(base.w[1],smile);
        const sleeping=base.w[2]*(1-smile);
        return {...base, yaw:yaw+v.yaw+spin,pitch:base.pitch+v.pitch,roll:base.roll+v.roll,
            y:base.y*(1-takeover)+v.y*bounceRoom,
            sx:(base.sx+(1-base.sx)*takeover)*(1+squish*.65),
            sy:(base.sy+(1-base.sy)*takeover)*(1-squish),whirl:base.whirl*(1-takeover),
            lookX:base.lookX+v.lookX,lookY:base.lookY+v.lookY,
            eyeOpen:base.eyeOpen*(1-Math.min(.5,Math.max(0,v.lid))),
            laugh:Math.max(base.laugh,smile),w:[Math.max(0,1-weight-sleeping),weight,sleeping]};
    }
    audit() { return {kind:this.kind,age:this.age,spinProgress:this.kind==='happy'?turnProgress(this.age):0,pending:this.pending??null,values:{...this.values},velocities:{...this.velocities}}; }
}
return GestureLayer;
})();
