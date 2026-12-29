"""What the editor lists for the complete effects and the one layer that have more than one version, written down by hand in the order of the list. A version that is still under review is in none of them."""
narrow, floor, soot, torn = "좁은 흰 심", "밀려 깔리는 먼지", "기둥 위로 풀리는 그을음", "찢겨 무너지는 불기둥"
wisp, grip = "풀리는 잔연", "빛까지 물고 있는 전류"
forked, trailing, licking = "두 겹으로 갈라지는 불길", "불끝에서 풀리는 연기", "휘어 오르는 불끝"
listed = {
    "fire/flame-pillar#sim-smoke": [floor, soot, soot+"과 "+floor],
    "fire/flame-pillar": [narrow, floor, narrow+"과 "+floor, soot, soot+"과 "+floor, narrow+"과 "+soot, narrow+", "+floor+"와 풀리는 그을음", torn, narrow+"과 "+torn, floor+"와 "+torn, narrow+", "+floor+"와 "+torn,
                          "풀리는 그을음과 "+torn, "풀리는 그을음, "+floor+"와 "+torn, narrow+", 풀리는 그을음과 "+torn, narrow+", "+floor+", 풀리는 그을음과 "+torn],
    "fire/fire-breath": [forked, trailing, forked+"과 풀리는 연기", licking, forked+"과 "+licking, licking+"과 풀리는 연기", forked+", "+licking+"과 풀리는 연기"],
    "fire/fire-tornado": ["감겨 도는 불길", "감겨 풀리는 연기", "감겨 도는 불길과 풀리는 연기"],
    "fire/flamethrower": ["크고 작은 불끝", "되말리는 매연", "크고 작은 불끝과 되말리는 매연"],
    "fire/meteor": ["꼬리에서 이어지는 연기", "꼬리를 끄는 불덩이", "꼬리를 끄는 불덩이와 꼬리에서 이어지는 연기"],
    "explosions/small-explosion": ["말려 오르는 연기", "말려 오르는 연기 4차", "찢겨 오르는 불길", "찢겨 오르는 불길과 말려 오르는 연기", "찢겨 오르는 불길과 말려 오르는 연기 4차"],
    "explosions/grenade": ["터지고 말리는 연기", "짧게 튀는 불길", "짧게 튀는 불길과 말리는 연기"],
    "explosions/barrel-explosion": ["기름 먹은 검은 연기", "통에서 솟는 불기둥", "통에서 솟는 불기둥과 검은 연기"],
    "explosions/dirt-explosion": ["솟는 흙먼지", "떨어진 자리마다 이는 흙먼지", "솟는 흙먼지와 떨어진 자리마다 이는 흙먼지"],
    "projectiles/homing-missile": ["궤적에 걸린 연기", "한쪽으로 튀는 불꽃", "한쪽으로 튀는 불꽃과 궤적에 걸린 연기"],
    "ice/frost-nova": ["좁은 발광", "바닥을 기는 냉기", "좁은 발광과 바닥을 기는 냉기"],
    "lightning/zap-hit": [wisp, grip, grip+"와 "+wisp],
    "impacts/ground-slam": ["달려 나가는 먼지", "한가운데서 갈라지는 지면"],
    "impacts/heavy-landing": ["발밑에서 밀려난 먼지", "발밑에서 갈라지는 지면"],
    "nature/thorns": ["가시마다 이는 흙먼지", "가라앉는 흙먼지", "가시마다 이는 흙먼지와 가라앉는 흙먼지"],
}


def confirmed(source, layer, search=None):
    """What a case of the comparison pages needs for a confirmed version: its material, the lists it stands in, and what finds the complete effect, if there is one."""
    lists = {"offered": source, "listed": source+"#"+layer}
    return dict(part=source+"#"+layer, **({"search": search} if search else {}), **{key: listed[name] for key, name in lists.items() if name in listed})
