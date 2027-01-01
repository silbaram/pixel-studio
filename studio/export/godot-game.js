// Trusted script templates are constant. All user-authored values live in data files.
export const godotFiles={
  'project.godot':`config_version=5
[application]
config/name="Pixel Studio Preview"
run/main_scene="res://main.tscn"
[display]
window/size/viewport_width=480
window/size/viewport_height=216
window/size/window_width_override=960
window/size/window_height_override=432
window/stretch/mode="viewport"
[rendering]
renderer/rendering_method="gl_compatibility"
textures/default_filters/use_nearest_mipmap_filter=false
environment/defaults/default_clear_color=Color(0.067,0.11,0.17,1)
`,
  'main.tscn':`[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Stage" type="Node2D"]
script = ExtResource("1")
`,
  'main.gd':`extends Node2D

var data: Dictionary
var images := {}
var textures := {}
var last_variant := 0
var owners := {}
var playing := []
var events := []
var cursor := 0
var elapsed := 0.0
var hits := 0
var index := 0
var sampled := 0
var checking := false
var stopped := false

func _ready():
    checking = OS.get_cmdline_user_args().has("--verify")
    data = JSON.parse_string(FileAccess.get_file_as_string("res://events.json"))
    if data.get("format") != "pixel-studio/atlas-events@1":
        get_tree().quit(1)
        return
    restore_times()
    for layer in data.layers:
        for sheet in [layer] + layer.get("variants", []):
            if sheet == null or textures.has(sheet.file):
                continue
            var pixels := Image.load_from_file("res://" + sheet.file)
            if pixels == null or pixels.is_empty():
                get_tree().quit(1)
                return
            if checking:
                images[sheet.file] = pixels
            textures[sheet.file] = ImageTexture.create_from_image(pixels)
    play(0)

# JSON.parse_string can miss the last binary digit of a decimal, so 43/30 s became a
# little less and its picture came one refresh before the web's. Every exported time is
# a whole number of 1/3,000,000 s. Rounding to it gives the very number the web reads.
func restore_time(seconds: float) -> float:
    return roundf(seconds * 3000000.0) / 3000000.0

func restore_times():
    for layer in data.layers:
        layer.delay = restore_time(layer.delay)
        for sheet in [layer] + layer.get("variants", []):
            if sheet != null:
                sheet.duration = restore_time(sheet.duration)
                for rect in sheet.frames:
                    rect.end = restore_time(rect.end)
    for run in data.runs:
        for event in run:
            event.at = restore_time(event.at)

func _unhandled_key_input(event):
    if event.pressed and not event.echo and event.keycode in [KEY_1, KEY_2, KEY_3]:
        play(event.keycode - KEY_1)
    elif event.pressed and not event.echo and event.keycode == KEY_V and data.has("variantCount"):
        play(index, last_variant % int(data.variantCount) + 1)

func reset():
    for item in playing:
        item.sprite.queue_free()
    playing.clear()
    owners.clear()
    events = []
    elapsed = 0.0
    cursor = 0
    hits = 0
    sampled = 0
    stopped = false
    queue_redraw()

func begin_cast(requested: int = 0) -> int:
    var count := int(data.get("variantCount", 1))
    if count <= 1:
        return 1
    if requested >= 1 and requested <= count:
        last_variant = requested
    elif last_variant == 0:
        last_variant = randi_range(1, count)
    else:
        var number := randi_range(1, count - 1)
        last_variant = number + 1 if number >= last_variant else number
    return last_variant

func play(which: int, requested: int = 0):
    reset()
    index = which
    events = data.runs[which]
    if data.has("variantCount"):
        var number := begin_cast(requested)
        events = events.duplicate(true)
        for event in events:
            if event.type == "shot":
                event.variantNumber = number
    queue_redraw()

func dispatch(event: Dictionary, at: float):
    stopped = false
    var point := Vector2(event.x, event.y)
    var previous: Vector2 = owners.get(event.id, event).get("point", point)
    var number := int(owners.get(event.id, {}).get("variantNumber", 1))
    if event.type == "shot":
        number = begin_cast(int(event.get("variantNumber", 0)))
    var pose := {"point":point,"angle":event.angle,"variantNumber":number}
    if event.type == "end":
        owners.erase(event.id)
    elif event.type == "shot" or event.type == "move":
        owners[event.id] = pose
    if event.type == "contact":
        hits += 1
    if event.type == "move" and (event.get("teleport", false) or previous.distance_to(point) < 0.001):
        return
    for i in data.layers.size():
        var layer: Dictionary = data.layers[i]
        if layer.trigger != event.type or (event.type == "end" and layer.reason != event.reason):
            continue
        var sheet: Dictionary = layer
        if number > 1 and layer.has("variants") and layer.variants[number - 2] != null:
            sheet = layer.variants[number - 2]
        var sprite := Sprite2D.new()
        sprite.z_index = int(layer.order)
        sprite.texture = textures[sheet.file]
        sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
        sprite.region_enabled = true
        sprite.centered = false
        sprite.offset = -Vector2(sheet.pivot.x, sheet.pivot.y)
        sprite.visible = false
        if layer.add:
            var blend := CanvasItemMaterial.new()
            blend.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
            sprite.material = blend
        var fixed := point
        var angle: float = event.angle
        if layer.get("anchorToFeet", false):
            var ground = event.get("groundY")
            if (ground is float or ground is int) and absf(ground) <= 1e7:
                # rect.dy already contains offsetY and the animated translation.
                fixed.y = ground - layer.offsetY
                angle = 0.0
        if event.type == "move":
            fixed = (previous + point) * 0.5
            angle = rad_to_deg((point - previous).angle())
            sprite.scale.x = previous.distance_to(point) / 84.0
        add_child(sprite)
        playing.append({"sprite":sprite,"id":event.id,"i":i,"sheet":sheet,"start":at+layer.delay,
            "pose":{"point":fixed,"angle":angle}})

func _process(delta):
    # A host can dispatch another event long after the last sprite disappeared.
    elapsed += delta
    if stopped:
        return
    while cursor < events.size() and events[cursor].at <= elapsed:
        dispatch(events[cursor], events[cursor].at)
        cursor += 1
    for j in range(playing.size()-1,-1,-1):
        var item: Dictionary = playing[j]
        var layer: Dictionary = data.layers[item.i]
        var sheet: Dictionary = item.sheet
        var age: float = elapsed - item.start
        var sprite: Sprite2D = item.sprite
        if (layer.follow and not owners.has(item.id)) or (not layer.loop and age >= sheet.duration):
            sprite.queue_free()
            playing.remove_at(j)
            continue
        if age < 0:
            continue
        var pose: Dictionary = owners[item.id] if layer.follow else item.pose
        sprite.rotation_degrees = pose.angle
        var time := fmod(age,float(sheet.duration))
        for rect in sheet.frames:
            if time < rect.end:
                sprite.position = pose.point + Vector2(rect.dx, rect.dy)
                sprite.region_rect = Rect2(rect.x,rect.y,rect.w,rect.h)
                break
        sprite.visible = true
        if checking:
            var region := Rect2i(sprite.region_rect)
            var pixels: Image = images[sheet.file]
            if not Rect2i(Vector2i.ZERO,pixels.get_size()).encloses(region) or not sprite.position.is_finite():
                get_tree().quit(1)
                return
            if sampled == 0 and pixels.get_region(region).get_used_rect().has_area():
                sampled += 1
            print("FRAME ", JSON.stringify([index, roundi(elapsed * 60), sheet.file, region.position.x,
                region.position.y, region.size.x, region.size.y, sprite.offset.x, sprite.offset.y,
                sprite.position.x, sprite.position.y, sprite.transform.x.x, sprite.transform.x.y]))
    if cursor == events.size() and playing.is_empty():
        stopped = true
        if checking:
            print("GODOT run=", index, " hits=", hits, " visible=", sampled, " remaining=", playing.size())
            if not owners.is_empty():
                get_tree().quit(1)
            elif index < 2:
                play(index + 1)
            else:
                get_tree().quit()

func _draw():
    draw_rect(Rect2(0,165,480,51),Color("#26374b"))
    draw_rect(Rect2(52,119,10,30),Color("#96c7fa"))
    draw_string(ThemeDB.fallback_font,Vector2(12,24),"1  Near     2  Far     3  Cancel",HORIZONTAL_ALIGNMENT_LEFT,-1,13)
    if last_variant > 0:
        draw_string(ThemeDB.fallback_font,Vector2(240,24),"V  Next variant     #" + str(last_variant),HORIZONTAL_ALIGNMENT_LEFT,-1,13)
    for event in events:
        if event.type == "contact":
            draw_arc(Vector2(event.x,event.y),12,0,TAU,24,Color("#cb9665"),2)
`
};
