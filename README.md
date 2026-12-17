# gw2-bltc-enhanced
A Chrome extension that transforms GW2BLTC into a split-pane GUI with more convenient price and ROI charts, bulk profitability calculations, and saveable filter presets.

## Installation
1. Download or clone this repository.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked** and navigate to the extension directory.
5. Open the [GW2BLTC Trading Post](https://www.gw2bltc.com/en/tp/search).

## Usage
Select any item in the market table to display its historical prices and profitability in the side panel. 


## Technical details
The extension is built using vanilla JavaScript, CSS and Chrome's Manifest V3 extension framework.
It operates directly on GW2BLTC's existing webpage.
Preferences and filter presets are stored locally using Chrome's storage API.

## Limitations
- Changes to GW2BLTC's website may affect extension functionality.

## Acknowledgements
Market data and historical records are provided by [GW2BLTC](https://www.gw2bltc.com/).
This project is an unofficial, independently developed browser extension and is not affiliated with GW2BLTC, ArenaNet or NCSOFT.
Guild Wars 2 and its associated assets belong to their respective owners.
