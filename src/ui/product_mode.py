"""The two ways the Product Portfolio page is opened, and so the two windows that are made from it: to see where the open design is used, or to
browse the products.

Each window is a palette of its own (the View Product Portfolio and the Browse Product Portfolio buttons open different ones), made from the same
page (``web/products``). The way is in the ``context`` its ``PaletteHost`` is made with, ``{"mode": ...}``; the page asks for it
(``palette_context``) when it starts and each time it is shown again.
"""

USAGE = "usage"   # where the open design is used (needs a design)
BROWSE = "browse"   # the products and what each holds, with no design needed
