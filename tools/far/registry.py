"""The far land's forms by name: `@form('id')` over a function that returns a mesh, or a mesh and what else the game is to know of it."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable


@dataclass
class Form:
    make: Callable
    sides: tuple


FORMS: dict[str, Form] = {}


def form(name: str, sides=(0, -40, 40, 180)):
    def keep(f):
        FORMS[name] = Form(f, sides)
        return f
    return keep
