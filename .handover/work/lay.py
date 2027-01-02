"""lay.py <out.png> <h> <yaw> <x0,x1,y0,y1> <id>: what the laid originals' points look like themselves where the tool lays them (the truth a level is held to), unlit"""
import sys; T='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[T,T+'/creatures']
import bpy, importlib
import numpy as np
from PIL import Image
import s7m, wear, wear_bodies, wear_sheet
from skeleton import Skeleton if False else None
