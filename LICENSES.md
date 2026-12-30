# Third-party code

Parts of this app are reimplemented from other people's code. Their notices
are kept here, as their licences ask.

## hatviz and spectreviz (Craig S. Kaplan) — BSD 3-Clause

`src/monotile.js` reimplements the hat tiling from
[hatviz](https://github.com/isohedral/hatviz) and the spectre tiling from
spectreviz (<https://cs.uwaterloo.ca/~csk/spectre/>, source
`spectreviz.tar.gz`), both by Craig S. Kaplan for the 2023 monotile papers of
David Smith, Joseph Samuel Myers, Craig S. Kaplan and Chaim Goodman-Strauss.
Both are released under the same licence, with the same copyright line:

```
BSD 3-Clause License

Copyright (c) 2023, Craig S. Kaplan

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## tactile-js (Craig S. Kaplan) — BSD 3-Clause

`src/isohedral.js` contains the tiling-type tables of Craig S. Kaplan's
[tactile-js](https://github.com/isohedral/tactile-js) (`lib/tactile.js`):
for each of the 81 isohedral types it includes, the edge shapes and
orientations, default parameters, and the coefficients that give the tile's
corners, its copies and its translations from the parameters. A few small
helpers (`makePoint`, `makeMatrix`, the edge orientation matrices and
`matchSeg`) are ported from the same file and marked there. The rest of the
module (placing each type in the app's wallpaper groups, edge bending,
colouring and checks) is new code. Tactile's licence:

```
BSD 3-Clause License

Copyright (c) 2018, Craig S. Kaplan
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## tilings (Andrew Stacey): LaTeX Project Public License 1.3c

`src/pentagon.js` reimplements, in JavaScript, the pentagon (Penrose P1)
Lindenmayer system from Andrew Stacey's TikZ library
[tilings](https://ctan.org/pkg/tilings) (CTAN `graphics/pgf/contrib/tilings`,
version 2.0, formerly `penrose`; source at <https://github.com/loopspace/tilings>).
CTAN lists it as Copyright 2014–2023 Andrew Stacey, under the LaTeX Project
Public License 1.3c. The package README says it is "Released under the LaTeX
Project Public License v1.3c or later". The licence text is at
<https://www.latex-project.org/lppl/lppl-1-3c/>.

No file of the package is copied or modified here. Only the tiles' shapes and
substitution rules are re-expressed in new code, so this note credits the
source and does not relicense anything.
