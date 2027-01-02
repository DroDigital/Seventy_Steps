for t in "Great Hypostyle Hall" "Temple of Edfu" "Ightham Mote" "Hypogeum of Ħal-Saflieni" "Sigiriya" "Dendera Temple complex" "Grand Gallery" "Penshurst Place" "Potala Palace" "Abu Simbel"; do
 for i in 1 2 3 4; do o=$(timeout 40 python3 -I get.py "$t"); echo "$o"; case "$o" in *ERR*) sleep 12;; *) break;; esac; done; sleep 3; done
