-- Profile pictures removed from v1 (initials only). Drop stored images to cut egress.
update members set photo_url = null where photo_url is not null;
