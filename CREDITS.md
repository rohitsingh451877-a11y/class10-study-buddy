# Asset Credits & Licenses

All diagrams, maps, and 3D models in this project are freely licensed and stored locally (except the `<model-viewer>` web component script loaded from Google's CDN with offline fallback).

---

## Map (Official Survey of India Boundary)

| File | Description | Creator / Source | License |
| --- | --- | --- | --- |
| `assets/maps/india-survey-of-india.svg` | States and Union Territories of India (official Survey of India external boundary) | Survey of India via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:States_of_India_(Survey_of_India).svg) (VRT Ticket #2023040810000569) | Public Domain |

---

## Biology Diagrams

*Note: For diagrams that originally contained embedded text labels (`nephron.svg`, `flower.svg`, `female-reproductive.svg`, `male-reproductive.svg`, `stomata.svg`, `excretory-system.svg`, `reflex-arc.svg`), `<text>` elements were removed and missing `viewBox` attributes were added so the diagrams work responsively in interactive "Label the Diagram" mode.*

| File | Description | Creator / Source | License |
| --- | --- | --- | --- |
| `assets/diagrams/human-heart.svg` | Sectional diagram of the human heart (no labels) | Stenemo via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Diagram_of_the_human_heart_(no_labels).svg) | CC BY-SA 4.0 |
| `assets/diagrams/nephron.svg` | Kidney nephron structure *(text labels removed for quiz mode)* | Artwork by Holly Fischer via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kidney_Nephron.svg) | CC BY 3.0 |
| `assets/diagrams/neuron.svg` | Neuron schema (no labels) | Dhp1080; SVG adaptation by Actam via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Derived_Neuron_schema_with_no_labels.svg) | CC BY-SA 3.0 |
| `assets/diagrams/human-brain.svg` | Human brain sagittal section | Patrick J. Lynch, medical illustrator via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brain_human_sagittal_section.svg) | CC BY 2.5 |
| `assets/diagrams/human-eye.svg` | Cross-section diagram of the human eye (without labels) | Jmarchn via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Diagram_of_human_eye_without_labels.svg) | CC BY-SA 3.0 |
| `assets/diagrams/flower.svg` | Mature flower reproductive diagram *(text labels removed for quiz mode)* | Mariana Ruiz (LadyofHats) via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mature_flower_diagram.svg) | Public Domain |
| `assets/diagrams/female-reproductive.svg` | Human female reproductive system *(measurement text removed for quiz mode)* | Jmarchn / CDC source via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Scheme_female_reproductive_non-labels.svg) | CC BY-SA 3.0 |
| `assets/diagrams/male-reproductive.svg` | Human male reproductive system *(text labels removed for quiz mode)* | Wumingbai via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Human_male_reproductive_system_en.svg) | CC BY-SA 4.0 |
| `assets/diagrams/digestive-system.svg` | Human digestive system (without labels) | Mariana Ruiz, Jmarchn via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Digestive_system_without_labels.svg) | Public Domain |
| `assets/diagrams/respiratory-system.svg` | Human respiratory system (complete, no labels) | Bibi Saint-Pol, Jmarchn via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Respiratory_system_complete_no_labels.svg) | CC BY-SA 3.0 |
| `assets/diagrams/stomata.svg` | Open and closed stomata guard cells *(text labels removed for quiz mode)* | Ali Zifan via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Opening_and_Closing_of_Stoma.svg) | CC BY-SA 4.0 |
| `assets/diagrams/excretory-system.svg` | Human urinary / excretory system *(number labels removed for quiz mode)* | Jordi March i Nogué via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Urinary_system.svg) | CC BY-SA 3.0 |
| `assets/diagrams/reflex-arc.svg` | Spinal reflex arc diagram *(letter labels removed for quiz mode)* | Verona Dethran via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Reflex_Arc.svg) | CC BY-SA 4.0 |
| `assets/diagrams/endocrine-system.svg` | Human endocrine glands diagram (no labels) | Termininja via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Endocrine_system.svg) | CC BY-SA 3.0 |
| `assets/diagrams/seed-germination.svg` | Germination of a dicot seed (stages, plumule, radicle, cotyledons) | Germinacion.png: Kat1992; derivative work: Begoon via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Germination.svg) | CC BY-SA 3.0 |

---

## 3D Models (`.glb`) & Viewer Component

| File / Library | Description | Creator / Source | License |
| --- | --- | --- | --- |
| `assets/models/human-heart.glb` | 3D anatomical human heart (atrial/ventricular walls, chambers, major vessels) | **BodyParts3D 4.0**, © The Database Center for Life Science (DBCLS); prepared/packaged by [OrganUI `heart-3d`](https://github.com/organui/heart-3d) | CC BY 4.0 International |
| `assets/models/methane.glb` | 3D ball-and-stick model of Methane ($\text{CH}_4$) | Generated from 3D conformer data (CID 297) from [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/297), National Library of Medicine | Public Domain |
| `assets/models/ethanol.glb` | 3D ball-and-stick model of Ethanol ($\text{C}_2\text{H}_5\text{OH}$) | Generated from 3D conformer data (CID 702) from [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/702), National Library of Medicine | Public Domain |
| `assets/models/ethanoic-acid.glb` | 3D ball-and-stick model of Ethanoic acid ($\text{CH}_3\text{COOH}$) | Generated from 3D conformer data (CID 176) from [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/176), National Library of Medicine | Public Domain |
| `<model-viewer>` | Google Web Component for interactive 3D glTF/GLB rendering | Google (`@google/model-viewer` v3.5.0) | Apache-2.0 |
