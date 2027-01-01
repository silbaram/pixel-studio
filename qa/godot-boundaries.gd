extends SceneTree

# Take the steps of web-boundaries.json in the exported scene. check-godot.mjs compares.
func _initialize():
    verify.call_deferred()

func numbers(text: String) -> PackedFloat64Array:
    return Marshalls.base64_to_raw(text).to_float64_array()

func see(stage) -> Array:
    var sprites := []
    for item in stage.playing:
        var s: Sprite2D = item.sprite
        if s.visible:
            var r := Rect2i(s.region_rect)
            sprites.append([item.get("sheet",stage.data.layers[item.i]).file,r.position.x,r.position.y,r.size.x,r.size.y,
                s.offset.x,s.offset.y,s.position.x,s.position.y,s.transform.x.x,s.transform.x.y])
    return [stage.hits,stage.playing.size(),stage.cursor == stage.events.size() and stage.playing.is_empty(),sprites]

func verify():
    var stage = load("res://main.tscn").instantiate()
    root.add_child(stage)
    stage.set_process(false)
    if stage.data.has("variantCount"):
        for i in range(32):
            var previous: int = stage.last_variant
            stage.play(i % 3)
            if stage.last_variant == previous or stage.last_variant < 1 or stage.last_variant > stage.data.variantCount:
                quit(1)
                return
            for event in stage.events:
                if event.type == "shot" and event.variantNumber != stage.last_variant:
                    quit(1)
                    return
    var drawn := []
    for row in JSON.parse_string(FileAccess.get_file_as_string("res://web-boundaries.json")).cases:
        var rows := []
        if row.has("run"):
            stage.play(int(row.run))
            for delta in numbers(row.deltas):
                stage._process(delta)
                rows.append(see(stage))
        else:
            stage.reset()
            for event in row.events:
                stage.dispatch(event, numbers(row.start)[0])
            for time in numbers(row.times):
                stage.elapsed = time
                stage._process(0.0)
                rows.append(see(stage))
        drawn.append(rows)
    var file := FileAccess.open("res://godot-boundaries.json", FileAccess.WRITE)
    file.store_string(JSON.stringify(drawn))
    file.close()
    print("Godot boundary steps written")
    quit(0)
