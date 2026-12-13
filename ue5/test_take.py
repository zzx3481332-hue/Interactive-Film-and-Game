import unittest
import math
from take import plan, validate

class TakeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = plan()
        cls.main = cls.manifest["sanctuary"]
        cls.side = cls.manifest["whitewing"]

    def test_time_and_join(self):
        self.assertEqual((len(self.main),len(self.side)),(468,96))
        self.assertEqual(self.side[0],self.main[270])
        self.assertEqual(self.side[-1],self.main[270])
        self.assertLess(math.dist(self.side[47]["Wing"][:3],self.side[47]["Hero"][:3]),180)
        self.assertNotEqual(self.side[40]["Hero"],self.main[270]["Hero"])

    def test_dolly_pushes_in_during_suspension(self):
        start,stop = self.main[241],self.main[270]
        self.assertLess(math.dist(start["Hero"][:3],stop["Hero"][:3]),36)
        self.assertGreater(math.dist(start["Camera"][:3],stop["Camera"][:3]),180)
        self.assertLess(stop["focus"],start["focus"]*.7)
        self.assertLess(self.main[111]["Camera"][2],80)
        self.assertLess(self.main[330]["Hero"][2],-450)
        self.assertLess(math.dist(self.main[385]["Bird"][:3],self.main[385]["Hero"][:3]),165)

    def test_reject_camera_teleport(self):
        validate(self.manifest)
        broken=plan()
        broken["sanctuary"][200]["Camera"][0]+=800
        with self.assertRaises(ValueError):
            validate(broken)

if __name__=="__main__":
    unittest.main()
