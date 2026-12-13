import unittest
from motion import perform, bvh, channels
from take import COUNTS, HOLD


class MotionTest(unittest.TestCase):
    def test_all_skeletons_and_face_return(self):
        for kind in channels:
            self.assertEqual(perform(kind,'sanctuary',HOLD),perform(kind,'whitewing',0))
            self.assertEqual(perform(kind,'whitewing',95),perform(kind,'whitewing',0))
            self.assertNotEqual(perform(kind,'whitewing',50),perform(kind,'whitewing',0))

    def test_motion_has_correct_layout(self):
        for film,count in COUNTS.items():
            for rig in ["Body","Bird","Wing","Bull"]:
                doc=bvh(rig,film)
                bones=doc.count("JOINT ")+1
                lines=doc.split('Frame Time: ')[1].splitlines()[1:]
                self.assertEqual(len(lines),count)
                self.assertTrue(all(len(row.split())==3+bones*3 for row in lines))

    def test_alternating_stride_and_independent_fingers(self):
        frames=[perform("Body","sanctuary",n) for n in range(95,112)]
        delta=[p["LeftUpLeg"][1]-p["RightUpLeg"][1] for p in frames]
        self.assertGreater(max(delta),50)
        self.assertLess(min(delta),-50)
        self.assertNotEqual(perform("Body","sanctuary",0)["RightHandIndex1"],frames[0]["RightHandIndex1"])


if __name__=="__main__":
    unittest.main()
