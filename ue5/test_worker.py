import unittest
from take import plan
from worker import verify, choose_join, frame_paths, inspect_media, anchors_for, validate_receipt


class WorkerTests(unittest.TestCase):
    def test_ue_camera_projects_socket_not_legacy_coordinates(self):
        demo={"Camera":[0,0,0,0,0,0],"lens":36}
        self.assertEqual(anchors_for(demo,[[100,0,0],[100,25,0],[-1,0,0],[100,0,10]]),
                         [[500,500],[750,500],None,[500,322]])
        demo["Camera"][5]=90
        self.assertEqual(anchors_for(demo,[[0,100,0]]),[[500,500]])

    def test_missing_hero_or_lamp_must_block_release(self):
        report={"engine":"5.6.1","sha256":"a","anchors":[[[500,300],[260,400],None,None,None] for _ in range(468)]}
        validate_receipt(report,"a")
        report["anchors"][270][1]=None
        with self.assertRaises(ValueError):
            validate_receipt(report,"a")

    def test_remote_is_data_not_executable(self):
        data=plan()
        verify(data)
        data['sanctuary'][100]['Hero'][0]+=4
        with self.assertRaises(ValueError):
            verify(data)

    def test_hold_patches_only_bookends(self):
        self.assertEqual([choose_join(i) for i in (0,1,48,94,95)],
                         [("sanctuary",270),("whitewing",1),("whitewing",48),
                          ("whitewing",94),("sanctuary",270)])

    def test_refuse_unrendered_or_incomplete(self):
        with self.assertRaises(ValueError):
            frame_paths('sanctuary',[])
        with self.assertRaises(ValueError):
            frame_paths('whitewing',['0000.png']*96)

    def test_non_1080p_is_not_accepted(self):
        info=dict(width=1920,height=1080,avg_frame_rate="24/1",nb_frames="468",codec_name="h264")
        inspect_media("sanctuary",info)
        with self.assertRaises(ValueError):
            inspect_media("sanctuary",dict(info,height=720))


if __name__=="__main__":
    unittest.main()
