"""Every finished picture of the snow levels: file name -> its layers. ("fx/" ones go to web/game-art/adventure/fx.)"""
import bare_ground, high_pass, lost_steps, pass_marker, pass_snow, snow_fence, worn_steps

ALL = {"prop_pass_marker": pass_marker.LAYERS, "bare_ground": bare_ground.LAYERS, "bare_ground_fill": bare_ground.FILL_LAYERS,
       **high_pass.PIECES, **snow_fence.PIECES, "fx/pass_snow": pass_snow.PIECES["pass_snow"],
       **worn_steps.PIECES, **lost_steps.PIECES}
