import {sampleWorld} from './depth.js';
// Build a readable program for the existing Python workspace. Never autorun submitted code.
export function program(rule,source){
 return `# PyPath | Dungeon Escape | free practice
# Add functions, variables or while loops. Run only code you trust.
walls = ${JSON.stringify(rule.walls)}
spikes = ${JSON.stringify(rule.spikes)}
door = ${rule.exit}
key = ${rule.key??'None'}
position = 0
collected = False
opened = False
steps = 0

def tile(n):
    return "ABCDEF"[n % 6] + str(n // 6 + 1)

def move(delta):
    global position, collected, steps
    steps += 1
    if steps > 60 or opened:
        raise ValueError("Stop after opening or within 60 moves.")
    target = position + delta
    if not 0 <= target < 36 or abs(target % 6 - position % 6) > 1:
        raise ValueError("Outside the grid from " + tile(position))
    if target in walls or target in spikes:
        raise ValueError("Blocked at " + tile(target))
    position = target
    collected = collected or position == key
    print(tile(position), "key held" if collected else "")

def move_right(): move(1)
def move_left(): move(-1)
def move_up(): move(-6)
def move_down(): move(6)
def at_door(): return position == door
def has_key(): return collected

def open():
    global opened
    if not at_door() or (key is not None and not collected):
        raise ValueError("Check the exit and key.")
    opened = True
    print("Escaped in", steps, "moves!")

print("Start A1 | Exit", tile(door))
# Your route begins here
${source}
# End route
if not opened:
    print("Stopped at", tile(position), "without opening the door.")
`;
}
export function deviceCheck(){
 const button=document.getElementById('measure'),output=document.getElementById('measurement');
 button.onclick=async()=>{
  const run=sampleWorld();
  if(!run){output.textContent='Select a visible WebGL stage with motion enabled. CSS fallback and reduced motion have no WebGL frame rate to report.';return}
  button.disabled=true;
  document.getElementById('stage').scrollIntoView({block:'center'});
  output.textContent='Sampling WebGL camera movement for 10 seconds. Keep this tab visible.';
  const frames=await run;button.disabled=false;
  if(!frames||frames.length<2){output.textContent='Sample interrupted. Open a visible stage and retry.';return}
  const intervals=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
  const fps=1000*intervals.length/(frames.at(-1)-frames[0]);
  output.textContent='WebGL · '+fps.toFixed(1)+' draw submissions/s · 95th percentile interval '+intervals[Math.ceil(.95*intervals.length)-1].toFixed(1)+' ms · '+intervals.filter(ms=>ms>25).length+' intervals above 25 ms. This measures submitted frames, not display refresh. No results leave this device.';
 };
}
