import { Redirect } from "expo-router";

/** The Add tab opens a sheet instead of a page. */
export default function Add() {
  return <Redirect href="/" />;
}
