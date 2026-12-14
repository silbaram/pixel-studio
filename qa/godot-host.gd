extends SceneTree

# Drive the exported scene as a host game would, including long idle gaps.
func _initialize():
    verify.call_deferred()

func verify():
    var stage = load("res://main.tscn").instantiate()
    root.add_child(stage)
    stage.set_process(false)
    stage.reset()
    stage._process(0.25)
    stage._process(4.75)
    stage.dispatch({"id":17,"type":"shot","x":70,"y":80,"angle":0}, 5.0)
    stage._process(0.2)
    stage.dispatch({"id":17,"type":"move","x":180,"y":80,"angle":90}, 5.2)
    stage._process(0.01)
    if stage.playing.size() != 1:
        quit(1)
        return
    var sprite: Sprite2D = stage.playing[0].sprite
    if not sprite.visible or not sprite.position.is_equal_approx(Vector2(187, 80)):
        quit(1)
        return
    stage.dispatch({"id":17,"type":"end","reason":"cancelled","x":180,"y":80,"angle":90}, 5.21)
    stage._process(0.01)
    if not stage.playing.is_empty() or not stage.owners.is_empty() or stage.hits != 0:
        quit(1)
        return
    print("PASS Godot external events after idle, offset and cancellation")
    quit(0)
