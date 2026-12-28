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
 button.onclick=()=>{
  button.disabled=true;
  const start=performance.now();let frames=0;
  function sample(now){
   if(document.hidden){output.textContent='Keep this tab visible and try again.';button.disabled=false;return}
   frames++;
   if(now-start<3000){requestAnimationFrame(sample);return}
   const renderer=document.querySelector('#stage canvas[data-ready]')?.clientWidth?'WebGL':'CSS';
   output.textContent=renderer+' · '+innerWidth+' × '+innerHeight+' · '+Math.round(frames*1000/(now-start))+' animation callbacks/s over 3 seconds. This measures browser scheduling, not rendered game FPS.';
   button.disabled=false;
  }
  output.textContent='Sampling locally. Try moving the pointer or running a level.';
  requestAnimationFrame(sample);
 };
}
